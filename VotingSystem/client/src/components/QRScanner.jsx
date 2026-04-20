import QRCode from 'react-qr-code';

const QRScanner = ({ value }) => (
  <div className="inline-flex rounded-3xl bg-white p-4">
    <QRCode value={value} />
  </div>
);

export default QRScanner;
