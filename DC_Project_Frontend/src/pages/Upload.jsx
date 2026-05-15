import { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import api, { orchestratorApi } from '../config/api';
import { HiOutlineCloudUpload, HiOutlineDocument, HiOutlineX, HiOutlineCheckCircle } from 'react-icons/hi';
import { FiUpload, FiFolder, FiUploadCloud } from 'react-icons/fi';
import toast from 'react-hot-toast';
import './Upload.css';

export default function Upload() {
  const [file, setFile] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadResult, setUploadResult] = useState(null);
  const fileInputRef = useRef(null);

  const formatFileSize = (bytes) => {
    if (!bytes) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) {
      setFile(droppedFile);
      setUploadResult(null);
    }
  };

  const handleFileSelect = (e) => {
    const selected = e.target.files[0];
    if (selected) {
      setFile(selected);
      setUploadResult(null);
    }
  };

  const removeFile = () => {
    setFile(null);
    setProgress(0);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    // Get username from sessionStorage user object
    const savedUser = sessionStorage.getItem('user');
    const username = savedUser ? JSON.parse(savedUser).name : '';
    if (!username) {
      toast.error('User session not found. Please log in again.');
      return;
    }

    const formData = new FormData();
    formData.append('username', username);
    formData.append('file', file);

    setUploading(true);
    setProgress(0);

    try {
      // Step 1: Upload file to orchestrator (format: -F "username=xxx" -F "file=@file")
      const uploadRes = await orchestratorApi.post('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (e) => {
          const pct = Math.round((e.loaded * 100) / e.total);
          setProgress(pct);
        },
      });

      // Step 2: Record file entry in auth server after successful upload
      const recordRes = await api.post('/files', {
        filename: file.name,
        file_size: file.size,
      });

      setUploadResult(recordRes.data);
      toast.success('File uploaded and sharded successfully!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const resetUpload = () => {
    setFile(null);
    setProgress(0);
    setUploadResult(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="upload-page">
      <div className="upload-inner">
        <div className="upload-header">
          <h1 className="upload-title">Upload File</h1>
          <p className="upload-subtitle">Your file will be sharded and distributed across storage nodes</p>
        </div>

        <div className="upload-card">
          {uploadResult ? (
            <div className="upload-success">
              <div className="upload-success-icon">
                <HiOutlineCheckCircle />
              </div>
              <h2 className="upload-success-title">File Uploaded Successfully!</h2>
              <p className="upload-success-desc">
                Your file has been sharded and distributed across storage nodes.
              </p>
              <div className="upload-success-actions">
                <button onClick={resetUpload} className="success-btn success-btn-primary">
                  <FiUploadCloud /> Upload Another
                </button>
                <Link to="/files" className="success-btn success-btn-secondary">
                  <FiFolder /> View My Files
                </Link>
              </div>
            </div>
          ) : (
            <>
              {/* Dropzone */}
              <div
                className={`dropzone ${dragOver ? 'drag-over' : ''}`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  style={{ display: 'none' }}
                  onChange={handleFileSelect}
                />
                <div className="dropzone-icon">
                  <HiOutlineCloudUpload />
                </div>
                <p className="dropzone-title">
                  Drag & drop your file here, or <span>browse</span>
                </p>
                <p className="dropzone-hint">Supports all file types • Max 100MB</p>
              </div>

              {/* Selected File */}
              {file && (
                <div className="selected-file">
                  <div className="selected-file-icon">
                    <HiOutlineDocument />
                  </div>
                  <div className="selected-file-info">
                    <div className="selected-file-name">{file.name}</div>
                    <div className="selected-file-size">{formatFileSize(file.size)}</div>
                  </div>
                  {!uploading && (
                    <button className="selected-file-remove" onClick={removeFile}>
                      <HiOutlineX size={18} />
                    </button>
                  )}
                </div>
              )}

              {/* Progress */}
              {uploading && (
                <div className="upload-progress">
                  <div className="progress-bar-wrapper">
                    <div className="progress-bar" style={{ width: `${progress}%` }} />
                  </div>
                  <div className="progress-info">
                    <span>Uploading & Sharding...</span>
                    <strong>{progress}%</strong>
                  </div>
                </div>
              )}

              {/* Upload Button */}
              <button
                className="upload-btn"
                onClick={handleUpload}
                disabled={!file || uploading}
              >
                {uploading ? (
                  <><div className="spinner" /> Uploading...</>
                ) : (
                  <><FiUpload /> Upload & Shard File</>
                )}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}