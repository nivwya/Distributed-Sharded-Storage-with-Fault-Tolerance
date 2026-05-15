import { useState } from 'react';
import { orchestratorApi } from '../config/api';
import { HiOutlineDocument, HiOutlinePhotograph, HiOutlineFilm, HiOutlineDocumentText, HiOutlineDownload } from 'react-icons/hi';
import toast from 'react-hot-toast';
import '../pages/FileHistory.css';

const FILE_ICONS = {
  image: { icon: <HiOutlinePhotograph />, className: 'img' },
  video: { icon: <HiOutlineFilm />, className: 'img' },
  pdf: { icon: <HiOutlineDocumentText />, className: 'doc' },
  doc: { icon: <HiOutlineDocumentText />, className: 'doc' },
  default: { icon: <HiOutlineDocument />, className: 'default' },
};

function getFileIcon(name) {
  const ext = (name || '').split('.').pop().toLowerCase();
  if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp'].includes(ext)) return FILE_ICONS.image;
  if (['mp4', 'avi', 'mov', 'mkv', 'webm'].includes(ext)) return FILE_ICONS.video;
  if (ext === 'pdf') return FILE_ICONS.pdf;
  if (['doc', 'docx', 'txt', 'rtf', 'odt'].includes(ext)) return FILE_ICONS.doc;
  return FILE_ICONS.default;
}

function formatFileSize(bytes) {
  if (!bytes) return '—';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function FileTable({ files, onRefresh }) {
  const [downloadingId, setDownloadingId] = useState(null);

  const handleDownload = async (file) => {
    const fileId = file._id || file.id;
    const fileName = file.fileName || file.name || 'download';
    setDownloadingId(fileId);

    // Get username from sessionStorage user object
    const savedUser = sessionStorage.getItem('user');
    const username = savedUser ? JSON.parse(savedUser).name : '';
    if (!username) {
      toast.error('User session not found. Please log in again.');
      setDownloadingId(null);
      return;
    }

    try {
      // Download from orchestrator API using GET /download?username=xxx&filename=xxx
      const res = await orchestratorApi.get('/download', {
        params: { username, filename: fileName },
        responseType: 'blob',
      });

      // Create download link
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', fileName);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      toast.success('File downloaded successfully!');
      if (onRefresh) onRefresh();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Download failed. Please try again.');
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <table className="file-table">
      <thead>
        <tr>
          <th>File Name</th>
          <th>Size</th>
          <th>Shards</th>
          <th>Status</th>
          <th>Uploaded</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
        {files.map((file) => {
          const fileId = file._id || file.id;
          const fileName = file.fileName || file.name || 'Untitled';
          const ext = fileName.split('.').pop();
          const iconInfo = getFileIcon(fileName);
          const status = file.status || 'completed';

          return (
            <tr key={fileId}>
              <td>
                <div className="file-name-cell">
                  <div className={`file-type-icon ${iconInfo.className}`}>
                    {iconInfo.icon}
                  </div>
                  <div>
                    <div className="file-name-text" title={fileName}>{fileName}</div>
                    <div className="file-name-ext">.{ext}</div>
                  </div>
                </div>
              </td>
              <td>{formatFileSize(file.fileSize || file.size)}</td>
              <td>{file.shardCount || file.shards || '—'}</td>
              <td>
                <span className={`file-status ${status}`}>
                  <span className="file-status-dot" />
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </span>
              </td>
              <td>{formatDate(file.createdAt || file.uploadedAt)}</td>
              <td>
                <div className="file-actions">
                  <button
                    className="file-download-btn"
                    onClick={() => handleDownload(file)}
                    disabled={downloadingId === fileId || status === 'processing'}
                  >
                    {downloadingId === fileId ? (
                      <><div className="spinner spinner-dark" style={{ width: 14, height: 14 }} /> Downloading</>
                    ) : (
                      <><HiOutlineDownload /> Download</>
                    )}
                  </button>
                </div>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}