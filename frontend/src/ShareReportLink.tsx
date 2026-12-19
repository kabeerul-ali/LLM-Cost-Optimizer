import { useState } from "react";
import { ArrowUpRight, Copy, Share2 } from "lucide-react";

export default function ShareReportLink({ url, openLink = false }: { url: string; openLink?: boolean }) {
  const [message, setMessage] = useState("");
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setMessage("Report link copied.");
    } catch {
      setMessage("Select and copy the report URL from the field above.");
    }
  }
  async function shareLink() {
    if (typeof navigator.share !== "function") { await copyLink(); return; }
    try {
      await navigator.share({ title: "Meterwise LLM cost report", url });
      setMessage("");
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) await copyLink();
    }
  }
  return <section className="report-share" aria-label="Share report">
    <label>Public report link<input className="report-share-url" value={url} readOnly onFocus={event => event.target.select()} /></label>
    <div className="report-share-actions">
      {openLink && <a className="report-share-button" href={url} target="_blank" rel="noopener noreferrer">Open report <ArrowUpRight size={15} /></a>}
      <button className="report-share-button" type="button" onClick={copyLink}><Copy size={15} /> Copy link</button>
      {typeof navigator.share === "function" && <button className="report-share-button" type="button" onClick={shareLink}><Share2 size={15} /> Share</button>}
    </div>
    {message && <small role="status">{message}</small>}
  </section>;
}
