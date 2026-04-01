import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import * as faceapi from 'face-api.js';
import toast from 'react-hot-toast';
import { ScanFace, RefreshCw, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const API_BASE = 'http://localhost:3000/api';

export default function FaceLogin() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [loading, setLoading] = useState(true);
  const [statusText, setStatusText] = useState('Đang khởi tạo camera...');
  const navigate = useNavigate();
  const { login } = useAuth();
  
  const [isSuccess, setIsSuccess] = useState(false);
  const scanInterval = useRef<any>(null);

  useEffect(() => {
    const loadModels = async () => {
      try {
        setStatusText('Đang tải mô hình AI...');
        const modelUrl = '/models';
        await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri(modelUrl),
          faceapi.nets.faceLandmark68Net.loadFromUri(modelUrl),
          faceapi.nets.faceRecognitionNet.loadFromUri(modelUrl)
        ]);
        setStatusText('Đang kết nối camera...');
        startVideo();
      } catch (err) {
        toast.error('Lỗi khi khởi tạo nhận diện khuôn mặt');
        setStatusText('Lỗi môi trường hệ thống');
        setLoading(false);
      }
    };
    loadModels();

    return () => {
      if (scanInterval.current) clearInterval(scanInterval.current);
      if (videoRef.current?.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const startVideo = () => {
    navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } })
      .then((stream) => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setLoading(false);
        setStatusText('Đang chờ khuôn mặt...');
      })
      .catch((err) => {
        toast.error('Không thể truy cập camera. Vui lòng cấp quyền.');
        setStatusText('Vui lòng cấp quyền sử dụng camera.');
        setLoading(false);
      });
  };

  const handleVideoPlay = () => {
    if (scanInterval.current) clearInterval(scanInterval.current);
    
    scanInterval.current = setInterval(async () => {
      if (!videoRef.current || isSuccess) return;

      const detection = await faceapi.detectSingleFace(
        videoRef.current,
        new faceapi.TinyFaceDetectorOptions()
      ).withFaceLandmarks().withFaceDescriptor();

      if (detection && detection.detection.score > 0.8) {
        clearInterval(scanInterval.current);
        handleFaceLogin(detection);
      }
    }, 1000);
  };

  const handleFaceLogin = async (detection: any) => {
    try {
      setIsSuccess(true);
      setStatusText('Đã nhận diện! Đang xác thực...');
      
      const descriptor = Array.from(detection.descriptor);
      const response = await axios.post(`${API_BASE}/auth/login-face`, { 
        descriptor
      }, { withCredentials: true });
      
      const { success, token, user } = response.data;
      
      if (success) {
        localStorage.setItem("token", token);
        localStorage.setItem("user", JSON.stringify(user));
        login({
          id: user.id,
          email: user.email,
          fullName: user.fullName,
          role: user.role,
        });

        toast.success(`Đăng nhập thành công! Xin chào ${user.fullName}`);
        const stream = videoRef.current?.srcObject as MediaStream;
        stream?.getTracks().forEach(track => track.stop());
        window.location.href = '/'; 
      }
      
    } catch (err: any) {
      toast.error('Khuôn mặt này chưa khớp tài khoản nào.');
      setStatusText('Không khớp! Đang thử lại...');
      setIsSuccess(false);
      handleVideoPlay();
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Background Decor */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-indigo-500/10 dark:bg-indigo-500/5 blur-[100px] rounded-full pointer-events-none"></div>

      <div className="max-w-md w-full bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl p-8 rounded-3xl shadow-2xl flex flex-col items-center border border-white/50 dark:border-slate-700/50 relative z-10">
        <button
          onClick={() => {
            const stream = videoRef.current?.srcObject as MediaStream;
            stream?.getTracks().forEach(track => track.stop());
            navigate('/login');
          }}
          className="absolute top-5 right-5 w-8 h-8 flex items-center justify-center bg-slate-100 dark:bg-slate-700 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-full transition-colors"
        >
          <X size={18} strokeWidth={2.5} />
        </button>

        <div className="bg-gradient-to-tr from-indigo-500 to-purple-500 shadow-lg shadow-indigo-500/30 w-16 h-16 rounded-2xl flex items-center justify-center text-white mb-6 relative transform rotate-3">
          <ScanFace size={28} />
          {isSuccess && (
             <div className="absolute inset-0 rounded-2xl border-2 border-white shadow-[0_0_20px_rgba(255,255,255,0.8)] animate-pulse"></div>
          )}
        </div>
        
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white mb-2 text-center tracking-tight">Đăng nhập Face ID</h1>
        <p className="text-slate-500 dark:text-slate-400 text-center text-sm mb-8 px-4">
          Hệ thống <strong className="text-indigo-500 dark:text-indigo-400">quét tự động</strong>. Hãy giữ khuôn mặt ở giữa khung hình.
        </p>

        <div className={`relative w-72 h-72 mb-4 rounded-full overflow-hidden bg-slate-100 dark:bg-slate-700 mx-auto shadow-inner ring-4 ring-offset-4 dark:ring-offset-slate-800 transition-all duration-500 ${isSuccess ? 'ring-emerald-500 shadow-[0_0_30px_rgba(16,185,129,0.4)]' : 'ring-indigo-500/30'}`}>
          <video 
            ref={videoRef} 
            autoPlay 
            muted 
            playsInline
            onPlay={handleVideoPlay}
            className="w-full h-full object-cover transform scale-x-[-1]" 
          />
          
          {!isSuccess && !loading && (
             <div className="absolute inset-0 bg-gradient-to-b from-transparent via-indigo-500/20 to-transparent animate-[pulse_2s_ease-in-out_infinite] pointer-events-none border-t-2 border-indigo-500/50"></div>
          )}

          {(loading || statusText) && (
            <div className={`absolute bottom-0 w-full py-3 flex flex-col items-center justify-center font-bold text-xs backdrop-blur-md transition-colors z-20 ${isSuccess ? 'bg-emerald-600/90 text-white' : 'bg-slate-900/80 text-white'}`}>
              <div className="flex items-center gap-2">
                {!isSuccess && <RefreshCw className="animate-spin text-indigo-400" size={14} />}
                {statusText}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}