import { useRef, useState } from 'react';
import * as ticketService from '../services/ticketService';

export default function AttachmentUploader({ ticketId, attachments, onUploaded }) {
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);

  async function handleFileChange(e) {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    setError(null);
    setProgress(0);

    try {
      const attachment = await ticketService.uploadAttachment(ticketId, file, (progressEvent) => {
        const { loaded, total } = progressEvent;
        if (total) {
          const percentage = Math.round((loaded * 100) / total);
          setProgress(percentage);
        }
      });
      onUploaded(attachment);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Upload failed');
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }

  async function handleDownload(fileId, filename) {
    setError(null);
    try {
      const blob = await ticketService.downloadAttachment(ticketId, fileId);
      const url = window.URL.createObjectURL(new Blob([blob]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to download attachment');
    }
  }

  return (
    <div className="attachment-uploader">
      <h4>Attachments</h4>
      <ul className="attachment-list">
        {attachments.map((a) => (
          <li key={a._id}>
            <button
              type="button"
              onClick={() => handleDownload(a._id, a.filename)}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--color-primary)',
                textDecoration: 'underline',
                cursor: 'pointer',
                padding: 0,
                font: 'inherit',
                textAlign: 'left',
              }}
            >
              {a.filename}
            </button>
            <span className="attachment-meta">{Math.round(a.size / 1024)} KB</span>
          </li>
        ))}
        {attachments.length === 0 && <li className="attachment-empty">No attachments yet</li>}
      </ul>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/gif,image/webp,application/pdf"
        onChange={handleFileChange}
        disabled={uploading}
      />
      {uploading && <p>Uploading... {progress}%</p>}
      {error && <p className="form-error">{error}</p>}
    </div>
  );
}
