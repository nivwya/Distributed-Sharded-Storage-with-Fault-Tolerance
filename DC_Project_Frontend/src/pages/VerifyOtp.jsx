import { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { HiOutlineMailOpen } from 'react-icons/hi';
import { FiCheck } from 'react-icons/fi';
import toast from 'react-hot-toast';
import './Auth.css';

const OTP_LENGTH = 6;

export default function VerifyOtp() {
  const location = useLocation();
  const navigate = useNavigate();
  const { verifyOtp, resendOtp } = useAuth();
  const email = location.state?.email;
  const flow = location.state?.flow || 'signup';

  const [otp, setOtp] = useState(new Array(OTP_LENGTH).fill(''));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [resendTimer, setResendTimer] = useState(60);
  const inputRefs = useRef([]);

  // Redirect if no email
  useEffect(() => {
    if (!email) {
      navigate('/signup', { replace: true });
    }
  }, [email, navigate]);

  // Countdown timer
  useEffect(() => {
    if (resendTimer <= 0) return;
    const interval = setInterval(() => {
      setResendTimer((t) => t - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [resendTimer]);

  const handleChange = (value, index) => {
    if (!/^\d*$/.test(value)) return;

    const newOtp = [...otp];
    newOtp[index] = value.slice(-1);
    setOtp(newOtp);
    setError('');

    // Auto-focus next
    if (value && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }

    // Auto-submit when all filled
    if (newOtp.every((d) => d !== '')) {
      handleVerify(newOtp.join(''));
    }
  };

  const handleKeyDown = (e, index) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').trim();
    if (!/^\d+$/.test(pastedData)) return;

    const digits = pastedData.slice(0, OTP_LENGTH).split('');
    const newOtp = [...otp];
    digits.forEach((d, i) => {
      newOtp[i] = d;
    });
    setOtp(newOtp);

    const nextEmpty = newOtp.findIndex((d) => d === '');
    if (nextEmpty !== -1) {
      inputRefs.current[nextEmpty]?.focus();
    } else {
      inputRefs.current[OTP_LENGTH - 1]?.focus();
      handleVerify(newOtp.join(''));
    }
  };

  const handleVerify = async (code) => {
    if (code.length !== OTP_LENGTH) {
      setError('Please enter the complete OTP');
      return;
    }

    setLoading(true);
    setError('');
    try {
      await verifyOtp(email, code, flow);
      toast.success('Email verified successfully!');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid OTP. Please try again.');
      setOtp(new Array(OTP_LENGTH).fill(''));
      inputRefs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    try {
      await resendOtp(email);
      setResendTimer(60);
      toast.success('New OTP sent to your email!');
    } catch (err) {
      toast.error('Failed to resend OTP');
    }
  };

  if (!email) return null;

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-icon">
            <HiOutlineMailOpen />
          </div>
          <h1 className="auth-title">Verify Email</h1>
          <p className="auth-subtitle">
            We sent a 6-digit code to<br />
            <strong style={{ color: 'var(--purple-600)' }}>{email}</strong>
          </p>
        </div>

        <div className="auth-form">
          {error && <div className="form-error">{error}</div>}

          <div className="otp-inputs" onPaste={handlePaste}>
            {otp.map((digit, i) => (
              <input
                key={i}
                ref={(el) => (inputRefs.current[i] = el)}
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                className={`otp-input ${digit ? 'filled' : ''}`}
                value={digit}
                onChange={(e) => handleChange(e.target.value, i)}
                onKeyDown={(e) => handleKeyDown(e, i)}
                maxLength={1}
                autoFocus={i === 0}
              />
            ))}
          </div>

          <button
            className="auth-submit"
            onClick={() => handleVerify(otp.join(''))}
            disabled={loading || otp.some((d) => d === '')}
          >
            {loading ? <div className="spinner" /> : <>Verify Email <FiCheck /></>}
          </button>

          <button
            className="resend-btn"
            onClick={handleResend}
            disabled={resendTimer > 0}
          >
            {resendTimer > 0
              ? `Resend OTP in ${resendTimer}s`
              : 'Resend OTP'}
          </button>
        </div>

        <div className="auth-footer">
          Wrong email? <a href="/signup">Go back</a>
        </div>
      </div>
    </div>
  );
}
