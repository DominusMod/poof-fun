import DraftResolver from "./DraftResolver";

export default async function NarrativePage({ params }: { params: Promise<{ slug: string }> }) {
const { slug } = await params;
return <DraftResolver slug={slug} />;
}

// Narratives are created at launch time (client-side drafts). Cache
// Components requires at least one static param for build validation;
// unknown slugs render the "not found" state in DraftResolver.
export function generateStaticParams() {
return [{ slug: "__preview__" }];
}
