import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../config/api';
import { HiOutlineCloudUpload, HiOutlineCollection, HiOutlineServer, HiOutlineChartBar, HiOutlineDocumentText, HiOutlineDownload } from 'react-icons/hi';
import { FiUpload, FiFolder, FiArrowRight } from 'react-icons/fi';
import FileTable from '../components/FileTable';
import './Dashboard.css';

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState({ totalFiles: 0, totalShards: 0, totalNodes: 0, totalDownloads: 0 });
  const [recentFiles, setRecentFiles] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      const [statsRes, filesRes] = await Promise.all([
        api.get('/files/stats').catch(() => ({ data: { totalFiles: 0, totalShards: 0, totalNodes: 3, totalDownloads: 0 } })),
        api.get('/files?limit=5').catch(() => ({ data: { files: [] } })),
      ]);
      setStats(statsRes.data);
      setRecentFiles(Array.isArray(filesRes.data) ? filesRes.data.slice(0, 5) : (filesRes.data.files || []).slice(0, 5));
    } catch (err) {
      // fallback
    } finally {
      setLoading(false);
    }
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  const formatDate = () => {
    return new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  return (
    <div className="dashboard">
      <div className="dashboard-inner">
        {/* Header */}
        <div className="dashboard-header">
          <h1 className="dashboard-greeting">
            {getGreeting()}, <span>{user?.name?.split(' ')[0] || 'User'}</span>
          </h1>
          <p className="dashboard-date">{formatDate()}</p>
        </div>

        {/* Stats */}
        <div className="stats-grid stagger-children">
          <div className="stat-card">
            <div className="stat-card-header">
              <div className="stat-icon purple"><HiOutlineDocumentText /></div>
              <span className="stat-trend up">↑ Active</span>
            </div>
            <div className="stat-value">{stats.totalFiles}</div>
            <div className="stat-label">Total Files Uploaded</div>
          </div>

          <div className="stat-card">
            <div className="stat-card-header">
              <div className="stat-icon blue"><HiOutlineCollection /></div>
            </div>
            <div className="stat-value">{stats.totalShards}</div>
            <div className="stat-label">Total Shards Created</div>
          </div>

          <div className="stat-card">
            <div className="stat-card-header">
              <div className="stat-icon green"><HiOutlineServer /></div>
            </div>
            <div className="stat-value">{stats.totalNodes}</div>
            <div className="stat-label">Storage Nodes Active</div>
          </div>

          <div className="stat-card">
            <div className="stat-card-header">
              <div className="stat-icon orange"><HiOutlineDownload /></div>
            </div>
            <div className="stat-value">{stats.totalDownloads}</div>
            <div className="stat-label">Total Downloads</div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="quick-actions">
          <Link to="/upload" className="quick-action-card">
            <div className="quick-action-icon purple">
              <FiUpload />
            </div>
            <div>
              <div className="quick-action-title">Upload New File</div>
              <div className="quick-action-desc">Shard and distribute a file across nodes</div>
            </div>
          </Link>

          <Link to="/files" className="quick-action-card">
            <div className="quick-action-icon blue">
              <FiFolder />
            </div>
            <div>
              <div className="quick-action-title">View All Files</div>
              <div className="quick-action-desc">Manage, download, and track your files</div>
            </div>
          </Link>
        </div>

        {/* Recent Files */}
        <div className="recent-section">
          <div className="recent-header">
            <h2 className="recent-title">Recent Files</h2>
            <Link to="/files" className="recent-view-all">
              View All <FiArrowRight style={{ verticalAlign: 'middle' }} />
            </Link>
          </div>

          {loading ? (
            <div style={{ padding: '3rem', display: 'flex', justifyContent: 'center' }}>
              <div className="spinner spinner-dark spinner-lg" />
            </div>
          ) : recentFiles.length > 0 ? (
            <FileTable files={recentFiles} onRefresh={fetchDashboard} />
          ) : (
            <div className="recent-empty">
              <div className="recent-empty-icon">
                <HiOutlineCloudUpload />
              </div>
              <p className="recent-empty-text">No files uploaded yet. Start by uploading your first file!</p>
              <Link to="/upload" className="recent-empty-btn">
                <FiUpload /> Upload File
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
