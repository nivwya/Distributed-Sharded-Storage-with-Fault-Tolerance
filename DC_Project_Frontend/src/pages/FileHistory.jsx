import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../config/api';
import { HiOutlineSearch, HiOutlineCloudUpload } from 'react-icons/hi';
import { FiUpload } from 'react-icons/fi';
import FileTable from '../components/FileTable';
import './FileHistory.css';

export default function FileHistory() {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('newest');

  useEffect(() => {
    fetchFiles();
  }, []);

  const fetchFiles = async () => {
    setLoading(true);
    try {
      const res = await api.get('/files');
      const data = Array.isArray(res.data) ? res.data : (res.data.files || []);
      setFiles(data);
    } catch (err) {
      setFiles([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredFiles = files
    .filter((f) => {
      const name = f.fileName || f.name || '';
      return name.toLowerCase().includes(search.toLowerCase());
    })
    .sort((a, b) => {
      const dateA = new Date(a.createdAt || a.uploadedAt || 0);
      const dateB = new Date(b.createdAt || b.uploadedAt || 0);
      if (sortBy === 'newest') return dateB - dateA;
      if (sortBy === 'oldest') return dateA - dateB;
      const nameA = (a.fileName || a.name || '').toLowerCase();
      const nameB = (b.fileName || b.name || '').toLowerCase();
      return nameA.localeCompare(nameB);
    });

  return (
    <div className="files-page">
      <div className="files-inner">
        {/* Header */}
        <div className="files-header">
          <div className="files-header-left">
            <h1>My Files</h1>
            <p>View and manage your uploaded files</p>
          </div>
          <Link to="/upload" className="files-upload-btn">
            <FiUpload /> Upload New File
          </Link>
        </div>

        {/* Toolbar */}
        <div className="files-toolbar">
          <div className="files-search">
            <HiOutlineSearch className="files-search-icon" />
            <input
              type="text"
              placeholder="Search files..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="files-filter"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="name">Name (A-Z)</option>
          </select>
        </div>

        {/* File Table */}
        <div className="files-table-card">
          {loading ? (
            <div className="files-loading">
              <div className="spinner spinner-dark spinner-lg" />
            </div>
          ) : filteredFiles.length > 0 ? (
            <FileTable files={filteredFiles} onRefresh={fetchFiles} />
          ) : (
            <div className="files-empty">
              <div className="files-empty-icon">
                <HiOutlineCloudUpload />
              </div>
              <h3 className="files-empty-title">
                {search ? 'No files found' : 'No files uploaded yet'}
              </h3>
              <p className="files-empty-desc">
                {search
                  ? 'Try adjusting your search terms'
                  : 'Upload your first file to get started with distributed file sharding'}
              </p>
              {!search && (
                <Link to="/upload" className="recent-empty-btn">
                  <FiUpload /> Upload File
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
