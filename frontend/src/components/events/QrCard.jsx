import { QRCodeSVG } from 'qrcode.react';
import { ExternalLink, Printer } from 'lucide-react';
import { Button } from '../ui/Button';

// QR code linking to an event's public menu, with open and print actions.
export default function QrCard({ token, name }) {
  const url = `${window.location.origin}/menu/${token}`;
  return (
    <div className="card qr-card">
      <QRCodeSVG value={url} size={136} />
      <div className="print-only"><strong>{name}</strong><br />Scan to view the menu</div>
      <div className="stack no-print">
        <a href={url} target="_blank" rel="noreferrer" className="icon-link"><ExternalLink size={16} aria-hidden="true" />Open menu page</a>
        <Button size="small" onClick={() => window.print()}><Printer size={16} aria-hidden="true" />Print QR</Button>
      </div>
    </div>
  );
}
