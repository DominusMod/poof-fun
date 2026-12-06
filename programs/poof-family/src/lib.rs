//! poof.fun token family program.
//!
//! A family is 1–10 SPL mints that share ONE supply count, ONE pot and ONE
//! price. The price depends only on family supply, so every name trades at the
//! same price. Buys mint the chosen name and move supply up; sells burn it and
//! pay out of the vault; swaps are 1:1 and do not move supply.
//!
//! FIRST DRAFT — needs `anchor build`, devnet testing and a security audit
//! before it holds real money.

use anchor_lang::prelude::*;
use anchor_lang::system_program;
use anchor_spl::token::{
    self, Burn, Mint, MintTo, SetAuthority, Token, TokenAccount, AuthorityType,
};

pub mod curve;
use curve::Curve;

declare_id!("Fg6PaFpoGXkYsidMpWTK6W2BeZ7FEfcYkg476zPFsLnS");

pub const MAX_NAMES: usize = 10;

#[program]
pub mod poof_family {
    use super::*;

    /// Create a family. The client creates the mints + metadata first, then
    /// passes them here; this hands mint authority to the family PDA.
    pub fn initialize_family(
        ctx: Context<InitializeFamily>,
        name: String,
        mints: Vec<Pubkey>,
        start_price: u64,
        end_price: u64,
        cap: u64,
        fee_bps: u16,
    ) -> Result<()> {
        require!(!mints.is_empty() && mints.len() <= MAX_NAMES, FamilyError::BadNameCount);
        require!(start_price > 0 && end_price >= start_price, FamilyError::BadCurve);
        require!(fee_bps < 10_000, FamilyError::BadFee);
        require!(ctx.remaining_accounts.len() == mints.len(), FamilyError::BadNameCount);

        let family = &mut ctx.accounts.family;
        family.creator = ctx.accounts.creator.key();
        family.name = name;
        family.name_count = mints.len() as u8;
        family.supply = 0;
        family.pot = 0;
        family.fees = 0;
        family.start_price = start_price;
        family.end_price = end_price;
        family.cap = cap;
        family.fee_bps = fee_bps;
        family.bump = ctx.bumps.family;
        family.mints = [Pubkey::default(); MAX_NAMES];
        family.name_supply = [0; MAX_NAMES];
        for (i, m) in mints.iter().enumerate() {
            family.mints[i] = *m;
        }

        // Hand each mint's authority to the family PDA so it can mint/burn.
        for (i, mint_info) in ctx.remaining_accounts.iter().enumerate() {
            let cpi_accounts = SetAuthority {
                current_authority: ctx.accounts.creator.to_account_info(),
                account_or_mint: mint_info.to_account_info(),
            };
            let cpi_ctx = CpiContext::new(ctx.accounts.token_program.to_account_info(), cpi_accounts);
            token::set_authority(cpi_ctx, AuthorityType::MintTokens, Some(family.key()))?;
            let _ = i;
        }
        Ok(())
    }

    /// Buy `amount_lamports` worth of one name. Fee goes to the treasury.
    pub fn buy(ctx: Context<Buy>, name_index: u8, amount_lamports: u64) -> Result<()> {
        let family = &mut ctx.accounts.family;
        let idx = name_index as usize;
        require!(idx < family.name_count as usize, FamilyError::BadName);
        require!(ctx.accounts.mint.key() == family.mints[idx], FamilyError::WrongMint);
        require!(family.supply < family.cap, FamilyError::Full);
        require!(amount_lamports > 0, FamilyError::BadAmount);

        let curve = curve_of(family);
        let fee = (amount_lamports as u128 * family.fee_bps as u128 / 10_000) as u64;
        let net = amount_lamports - fee;

        let area_before = curve.area(family.supply as u128);
        let mut supply_after = curve.supply_for_area(area_before + net as u128);
        if supply_after > family.cap as u128 {
            supply_after = family.cap as u128;
        }
        let tokens_out = (supply_after - family.supply as u128) as u64;
        require!(tokens_out > 0, FamilyError::BadAmount);

        // Buyer pays the full amount into the vault.
        system_program::transfer(
            CpiContext::new(
                ctx.accounts.system_program.to_account_info(),
                system_program::Transfer {
                    from: ctx.accounts.buyer.to_account_info(),
                    to: ctx.accounts.vault.to_account_info(),
                },
            ),
            amount_lamports,
        )?;

        // Fee leaves the vault for the treasury.
        if fee > 0 {
            let seeds: &[&[u8]] = &[b"vault", family.key().as_ref(), &[ctx.bumps.vault]];
            system_program::transfer(
                CpiContext::new_with_signer(
                    ctx.accounts.system_program.to_account_info(),
                    system_program::Transfer {
                        from: ctx.accounts.vault.to_account_info(),
                        to: ctx.accounts.treasury.to_account_info(),
                    },
                    &[seeds],
                ),
                fee,
            )?;
        }

        // Mint the chosen name to the buyer.
        let fam_seeds: &[&[u8]] = &[
            b"family",
            family.creator.as_ref(),
            family.name.as_bytes(),
            &[family.bump],
        ];
        token::mint_to(
            CpiContext::new_with_signer(
                ctx.accounts.token_program.to_account_info(),
                MintTo {
                    mint: ctx.accounts.mint.to_account_info(),
                    to: ctx.accounts.buyer_token_account.to_account_info(),
                    authority: family.to_account_info(),
                },
                &[fam_seeds],
            ),
            tokens_out,
        )?;

        family.supply += tokens_out;
        family.name_supply[idx] += tokens_out;
        family.pot += net;
        family.fees += fee;
        Ok(())
    }

    /// Sell `amount_tokens` of one name, paid out of the vault.
    pub fn sell(ctx: Context<Sell>, name_index: u8, amount_tokens: u64) -> Result<()> {
        let family = &mut ctx.accounts.family;
        let idx = name_index as usize;
        require!(idx < family.name_count as usize, FamilyError::BadName);
        require!(ctx.accounts.mint.key() == family.mints[idx], FamilyError::WrongMint);
        require!(amount_tokens > 0 && amount_tokens <= family.name_supply[idx], FamilyError::BadAmount);

        let curve = curve_of(family);
        let area_before = curve.area(family.supply as u128);
        let supply_after = family.supply as u128 - amount_tokens as u128;
        let area_after = curve.area(supply_after);
        let lamports_out = (area_before - area_after) as u64;
        require!(lamports_out <= family.pot, FamilyError::InsufficientPot);

        token::burn(
            CpiContext::new(
                ctx.accounts.token_program.to_account_info(),
                Burn {
                    mint: ctx.accounts.mint.to_account_info(),
                    from: ctx.accounts.seller_token_account.to_account_info(),
                    authority: ctx.accounts.seller.to_account_info(),
                },
            ),
            amount_tokens,
        )?;

        let seeds: &[&[u8]] = &[b"vault", family.key().as_ref(), &[ctx.bumps.vault]];
        system_program::transfer(
            CpiContext::new_with_signer(
                ctx.accounts.system_program.to_account_info(),
                system_program::Transfer {
                    from: ctx.accounts.vault.to_account_info(),
                    to: ctx.accounts.seller.to_account_info(),
                },
                &[seeds],
            ),
            lamports_out,
        )?;

        family.supply -= amount_tokens;
        family.name_supply[idx] -= amount_tokens;
        family.pot -= lamports_out;
        Ok(())
    }

    /// Swap one name for another at 1:1. Supply and price do not change.
    pub fn swap(ctx: Context<Swap>, from_index: u8, to_index: u8, amount: u64) -> Result<()> {
        let family = &mut ctx.accounts.family;
        let from = from_index as usize;
        let to = to_index as usize;
        require!(from < family.name_count as usize && to < family.name_count as usize, FamilyError::BadName);
        require!(from != to, FamilyError::BadName);
        require!(ctx.accounts.from_mint.key() == family.mints[from], FamilyError::WrongMint);
        require!(ctx.accounts.to_mint.key() == family.mints[to], FamilyError::WrongMint);
        require!(amount > 0 && amount <= family.name_supply[from], FamilyError::BadAmount);

        token::burn(
            CpiContext::new(
                ctx.accounts.token_program.to_account_info(),
                Burn {
                    mint: ctx.accounts.from_mint.to_account_info(),
                    from: ctx.accounts.from_token_account.to_account_info(),
                    authority: ctx.accounts.owner.to_account_info(),
                },
            ),
            amount,
        )?;

        let fam_seeds: &[&[u8]] = &[
            b"family",
            family.creator.as_ref(),
            family.name.as_bytes(),
            &[family.bump],
        ];
        token::mint_to(
            CpiContext::new_with_signer(
                ctx.accounts.token_program.to_account_info(),
                MintTo {
                    mint: ctx.accounts.to_mint.to_account_info(),
                    to: ctx.accounts.to_token_account.to_account_info(),
                    authority: family.to_account_info(),
                },
                &[fam_seeds],
            ),
            amount,
        )?;

        family.name_supply[from] -= amount;
        family.name_supply[to] += amount;
        Ok(())
    }
}

fn curve_of(f: &Family) -> Curve {
    Curve {
        start_price: f.start_price,
        end_price: f.end_price,
        cap: f.cap,
        fee_bps: f.fee_bps,
    }
}

#[account]
#[derive(InitSpace)]
pub struct Family {
    pub creator: Pubkey,
    #[max_len(32)]
    pub name: String,
    pub name_count: u8,
    pub supply: u64,
    pub pot: u64,
    pub fees: u64,
    pub start_price: u64,
    pub end_price: u64,
    pub cap: u64,
    pub fee_bps: u16,
    pub bump: u8,
    pub mints: [Pubkey; MAX_NAMES],
    pub name_supply: [u64; MAX_NAMES],
}

#[derive(Accounts)]
#[instruction(name: String)]
pub struct InitializeFamily<'info> {
    #[account(mut)]
    pub creator: Signer<'info>,
    #[account(
        init,
        payer = creator,
        space = 8 + Family::INIT_SPACE,
        seeds = [b"family", creator.key().as_ref(), name.as_bytes()],
        bump
    )]
    pub family: Account<'info, Family>,
    #[account(init, payer = creator, space = 0, seeds = [b"vault", family.key().as_ref()], bump)]
    pub vault: SystemAccount<'info>,
    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct Buy<'info> {
    #[account(mut)]
    pub buyer: Signer<'info>,
    #[account(mut, seeds = [b"family", family.creator.as_ref(), family.name.as_bytes()], bump = family.bump)]
    pub family: Account<'info, Family>,
    #[account(mut, seeds = [b"vault", family.key().as_ref()], bump)]
    pub vault: SystemAccount<'info>,
    #[account(mut)]
    pub mint: Account<'info, Mint>,
    #[account(mut)]
    pub buyer_token_account: Account<'info, TokenAccount>,
    #[account(mut)]
    pub treasury: SystemAccount<'info>,
    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct Sell<'info> {
    #[account(mut)]
    pub seller: Signer<'info>,
    #[account(mut, seeds = [b"family", family.creator.as_ref(), family.name.as_bytes()], bump = family.bump)]
    pub family: Account<'info, Family>,
    #[account(mut, seeds = [b"vault", family.key().as_ref()], bump)]
    pub vault: SystemAccount<'info>,
    #[account(mut)]
    pub mint: Account<'info, Mint>,
    #[account(mut)]
    pub seller_token_account: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct Swap<'info> {
    #[account(mut)]
    pub owner: Signer<'info>,
    #[account(mut, seeds = [b"family", family.creator.as_ref(), family.name.as_bytes()], bump = family.bump)]
    pub family: Account<'info, Family>,
    #[account(mut)]
    pub from_mint: Account<'info, Mint>,
    #[account(mut)]
    pub to_mint: Account<'info, Mint>,
    #[account(mut)]
    pub from_token_account: Account<'info, TokenAccount>,
    #[account(mut)]
    pub to_token_account: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
}

#[error_code]
pub enum FamilyError {
    #[msg("A family holds 1–10 names.")]
    BadNameCount,
    #[msg("Name index is outside this family.")]
    BadName,
    #[msg("Mint does not match this name.")]
    WrongMint,
    #[msg("Invalid curve settings.")]
    BadCurve,
    #[msg("Invalid fee setting.")]
    BadFee,
    #[msg("Amount must be positive.")]
    BadAmount,
    #[msg("This family is full.")]
    Full,
    #[msg("The vault cannot cover this sell.")]
    InsufficientPot,
}
