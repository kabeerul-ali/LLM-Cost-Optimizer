import Link from "next/link";
import { BarChart3, FileQuestion } from "lucide-react";

export default function ReportNotFound() {
  return (
    <main className="public-report-shell public-report-missing">
      <Link className="brand" href="/">
        <span className="brand-mark"><BarChart3 size={19} /></span>
        <span>meterwise<span className="brand-dot">.</span></span>
      </Link>
      <FileQuestion size={38} />
      <h1>This report link is unavailable.</h1>
      <p>The link may be incorrect, or the report may no longer be available.</p>
      <Link className="primary-button" href="/">Open the cost optimizer</Link>
    </main>
  );
}
