//! Family curve math — integer only, mirrors lib/family.ts.
//!
//! price(s) = start + slope * s, where s is family supply in base units.
//! area(s)  = start*s + slope*s^2/2  (lamports needed to reach s).
//! Prices are lamports per whole token (1e6 base units, 6 decimals).

pub const TOKEN_UNITS: u128 = 1_000_000;

pub struct Curve {
    /// Lamports per whole token at supply 0.
    pub start_price: u64,
    /// Lamports per whole token at supply = cap.
    pub end_price: u64,
    /// Family supply cap, in base units.
    pub cap: u64,
    /// Buy fee in basis points.
    pub fee_bps: u16,
}

impl Curve {
    /// Lamports needed to take supply from 0 to `s`.
    pub fn area(&self, s: u128) -> u128 {
        let p0 = self.start_price as u128;
        let p1 = self.end_price as u128;
        let cap = self.cap as u128;
        let num = 2 * p0 * s * cap + (p1 - p0) * s * s;
        num / (2 * cap * TOKEN_UNITS)
    }

    /// Supply reached by spending `area` lamports from 0.
    pub fn supply_for_area(&self, area: u128) -> u128 {
        let p0 = self.start_price as u128;
        let p1 = self.end_price as u128;
        let cap = self.cap as u128;
        let a = area * TOKEN_UNITS;
        // (p1-p0)*s^2 + 2*p0*cap*s - 2*cap*a = 0
        let b = 2 * p0 * cap;
        let disc = b * b + 8 * (p1 - p0) * cap * a;
        let root = isqrt(disc);
        (root - b) / (2 * (p1 - p0))
    }
}

/// Integer square root (Newton).
pub fn isqrt(n: u128) -> u128 {
    if n == 0 {
        return 0;
    }
    let mut x = n;
    let mut y = (x + 1) / 2;
    while y < x {
        x = y;
        y = (x + n / x) / 2;
    }
    x
}
