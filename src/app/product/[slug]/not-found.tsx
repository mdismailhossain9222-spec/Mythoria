import Link from "next/link";

export default function ProductNotFound() {
  return <div className="product-not-found shell">
    <div className="eyebrow"><span className="diamond-mark" aria-hidden="true" /> 404 / MASK NOT FOUND</div>
    <h1>THIS FACE<br /><span>ISN’T IN THE COLLECTION.</span></h1>
    <p>The mask you’re looking for doesn’t exist in the current MYTHORIA line. Browse the collection or start a fresh order.</p>
    <div className="product-not-found__actions">
      <Link href="/#collection" className="button button--white">BACK TO THE COLLECTION <span aria-hidden="true">→</span></Link>
      <Link href="/order" className="text-link text-link--light">BUILD YOUR ORDER <span aria-hidden="true">→</span></Link>
    </div>
  </div>;
}