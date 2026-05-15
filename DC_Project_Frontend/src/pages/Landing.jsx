import { Link } from 'react-router-dom';
import { HiOutlineCloudUpload, HiOutlineShieldCheck, HiOutlineLightningBolt, HiOutlineServer, HiOutlineDownload, HiOutlineClock } from 'react-icons/hi';
import { FiArrowRight, FiDatabase, FiCpu, FiLock, FiZap, FiGrid, FiHardDrive } from 'react-icons/fi';
import './Landing.css';

export default function Landing() {
  return (
    <div className="landing">
      {/* Hero Section */}
      <section className="hero">
        <div className="hero-inner">
          <div className="hero-content">
            <div className="hero-badge">
              <span className="hero-badge-dot" />
              Built by 5 Stubs
            </div>
            <h1 className="hero-title">
              Your Files,{' '}
              <span className="highlight">Sharded &amp; Secured</span>{' '}
              Across the Cloud
            </h1>
            <p className="hero-description">
              Upload your files and watch them get intelligently split into encrypted shards,
              distributed across multiple storage nodes, and reassembled on demand.
              Powered by distributed systems technology.
            </p>
            <div className="hero-actions">
              <Link to="/signup" className="hero-btn hero-btn-primary">
                Get Started <FiArrowRight />
              </Link>
              <Link to="/login" className="hero-btn hero-btn-secondary">
                Sign In
              </Link>
            </div>
          </div>

          <div className="hero-visual">
            <div className="hero-graphic">
              <div className="hero-nodes">
                <div className="hero-node">
                  <div className="hero-node-icon purple"><FiCpu /></div>
                  <div className="hero-node-label">Node 1</div>
                  <div className="hero-node-value">Active</div>
                </div>
                <div className="hero-node">
                  <div className="hero-node-icon blue"><FiCpu /></div>
                  <div className="hero-node-label">Node 2</div>
                  <div className="hero-node-value">Active</div>
                </div>
                <div className="hero-node">
                  <div className="hero-node-icon purple"><FiCpu /></div>
                  <div className="hero-node-label">Node 3</div>
                  <div className="hero-node-value">Active</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="features" id="features">
        <div className="features-inner">
          <div className="section-label">Features</div>
          <h2 className="section-title">Why choose Distributed File Sharding?</h2>
          <p className="section-subtitle">
            Our platform ensures your data is safe, fast, and always accessible through cutting-edge distributed systems architecture.
          </p>

          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon purple">
                <HiOutlineCloudUpload />
              </div>
              <h3 className="feature-title">Seamless Upload</h3>
              <p className="feature-desc">
                Drag and drop or select files to upload. Our system automatically handles sharding and distribution.
              </p>
            </div>

            <div className="feature-card">
              <div className="feature-icon blue">
                <HiOutlineShieldCheck />
              </div>
              <h3 className="feature-title">Encrypted Shards</h3>
              <p className="feature-desc">
                Each file shard is encrypted individually before being distributed across storage nodes for maximum security.
              </p>
            </div>

            <div className="feature-card">
              <div className="feature-icon green">
                <HiOutlineLightningBolt />
              </div>
              <h3 className="feature-title">Fast Retrieval</h3>
              <p className="feature-desc">
                Parallel retrieval from multiple nodes ensures your files are reassembled and ready in seconds.
              </p>
            </div>

            <div className="feature-card">
              <div className="feature-icon purple">
                <HiOutlineServer />
              </div>
              <h3 className="feature-title">Distributed Storage</h3>
              <p className="feature-desc">
                Files are distributed across multiple independent storage nodes with redundancy for fault tolerance.
              </p>
            </div>

            <div className="feature-card">
              <div className="feature-icon blue">
                <HiOutlineDownload />
              </div>
              <h3 className="feature-title">One-Click Download</h3>
              <p className="feature-desc">
                Download your reassembled files with a single click. The shards are merged transparently.
              </p>
            </div>

            <div className="feature-card">
              <div className="feature-icon green">
                <HiOutlineClock />
              </div>
              <h3 className="feature-title">File History</h3>
              <p className="feature-desc">
                Track all your uploaded files, their shard distribution, and download history in one dashboard.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="how-it-works">
        <div className="how-it-works-inner">
          <div className="section-label">Process</div>
          <h2 className="section-title">How It Works</h2>
          <p className="section-subtitle">
            A simple four-step process powered by complex distributed systems under the hood.
          </p>

          <div className="steps">
            <div className="step-card">
              <div className="step-number">1</div>
              <h3 className="step-title">Upload File</h3>
              <p className="step-desc">
                Select and upload your file through our intuitive interface.
              </p>
            </div>
            <div className="step-card">
              <div className="step-number">2</div>
              <h3 className="step-title">File Sharding</h3>
              <p className="step-desc">
                The file is split into encrypted shards using our distributed algorithm.
              </p>
            </div>
            <div className="step-card">
              <div className="step-number">3</div>
              <h3 className="step-title">Node Distribution</h3>
              <p className="step-desc">
                Shards are distributed and stored across multiple storage nodes.
              </p>
            </div>
            <div className="step-card">
              <div className="step-number">4</div>
              <h3 className="step-title">Reassemble & Download</h3>
              <p className="step-desc">
                On request, shards are collected, merged, and the original file is returned.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <div className="footer-inner">
          <div className="footer-brand">
            <div className="footer-logo">FS</div>
            <span className="footer-text">Distributed File Sharding</span>
          </div>
          <div className="footer-team">
            Built with ♥ by <span>5 Stubs</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
