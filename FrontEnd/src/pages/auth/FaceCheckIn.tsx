import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import * as faceapi from 'face-api.js';
import toast from 'react-hot-toast';
import { ScanFace, RefreshCw, CheckCircle2, ChevronLeft } from 'lucide-react';

const API_BASE = 'http://localhost:3000/api';

export default function FaceCheckIn() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [loading, setLoading] = useState(true);
  const [statusText, setStatusText] = useState('Đang khởi tạo camera...');
  const navigate = useNavigate();
  const scanInterval = useRef<any>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [searchParams] = useSearchParams();
  
  const targetDate = searchParams.get('date');
  const targetShift = searchParams.get('shift');

  useEffect(() => {
    if (!targetDate || !targetShift) {
      toast.error('Thiếu thông tin ca làm việc để check-in');
      navigate(-1);
      return;
    }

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
        toast.error('Lỗi khi khởi tạo nhận diện');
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
  }, [targetDate, targetShift, navigate]);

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
        handleCheckIn(detection);
      }
    }, 1000);
  };

  const handleCheckIn = async (detection: any) => {
    try {
      setIsSuccess(true);
      setStatusText('Đã nhận diện! Đang ghi nhận...');
      
      const descriptor = Array.from(detection.descriptor);
      const res = await axios.post(`${API_BASE}/schedules/check-in`, { 
        descriptor, date: targetDate, shift: targetShift
      }, { withCredentials: true });
      
      const statusMessage = res.data.checkInStatus === 'late' 
        ? `Bạn đã vào làm trễ vào lúc ${new Date(res.data.checkInTime).toLocaleTimeString('vi-VN')}` 
        : `Check-in đúng giờ vào lúc ${new Date(res.data.checkInTime).toLocaleTimeString('vi-VN')}`;

      toast.success(statusMessage, { duration: 5000 });
      
      const stream = videoRef.current?.srcObject as MediaStream;
      stream?.getTracks().forEach(track => track.stop());
      navigate('/my-schedule');
    } catch (err: any) {
      toast.error('Nhận diện chưa khớp hoặc lỗi check-in. Đang thử lại...');
      setStatusText('Không khớp! Đang thử lại...');
      setIsSuccess(false);
      handleVideoPlay();
    }
  };

  return (
    <div className="min-h-[80vh] bg-slate-50 dark:bg-slate-900 flex flex-col items-center justify-center p-4">
      <div className="max-w-md w-full bg-white dark:bg-slate-800 p-8 rounded-3xl shadow-xl flex flex-col items-center border border-slate-200 dark:border-slate-700">
        
        <div className="w-16 h-16 bg-gradient-to-tr from-emerald-400 to-teal-500 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-emerald-500/30 mb-6 relative transform rotate-3">
          {isSuccess ? <CheckCircle2 size={32} /> : <ScanFace size={32} />}
        </div>
        
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white mb-2 text-center tracking-tight">Check-in Ca Làm Việc</h1>
        <div className="inline-flex items-center px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-sm font-medium mb-8">
          Ca <span className="text-emerald-600 dark:text-emerald-400 font-bold mx-1">{targetShift === 'morning' ? 'Sáng' : 'Chiều'}</span> ngày {targetDate}
        </div>

        <div className={`relative w-72 h-72 mb-6 rounded-full overflow-hidden bg-slate-100 dark:bg-slate-700 mx-auto shadow-inner ring-4 ring-offset-4 dark:ring-offset-slate-800 transition-all duration-500 ${isSuccess ? 'ring-emerald-500 shadow-[0_0_30px_rgba(16,185,129,0.4)]' : 'ring-emerald-500/30'}`}>
          <video 
            ref={videoRef} 
            autoPlay 
            muted 
            playsInline
            onPlay={handleVideoPlay}
            className="w-full h-full object-cover transform scale-x-[-1]" 
          />
          
          {!isSuccess && !loading && (
             <div className="absolute inset-0 bg-gradient-to-b from-transparent via-emerald-500/20 to-transparent animate-[pulse_2s_ease-in-out_infinite] pointer-events-none border-t-2 border-emerald-500/50"></div>
          )}

          {(loading || statusText) && (
            <div className={`absolute inset-0 flex flex-col items-center justify-center backdrop-blur-sm z-10 text-white p-4 text-center transition-colors ${isSuccess ? 'bg-emerald-600/80' : 'bg-slate-900/60'}`}>
              {!isSuccess && <RefreshCw className="animate-spin mb-3 text-emerald-400" size={32} />}
              <p className="text-sm font-bold tracking-wide">{statusText}</p>
            </div>
          )}
        </div>
        
        <button
          onClick={() => {
            const stream = videoRef.current?.srcObject as MediaStream;
            stream?.getTracks().forEach(track => track.stop());
            navigate(-1);
          }}
          disabled={isSuccess}
          className="w-full mt-2 flex items-center justify-center gap-2 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white font-semibold py-3 rounded-xl transition-colors disabled:opacity-50 hover:bg-slate-100 dark:hover:bg-slate-700"
        >
          <ChevronLeft size={18} /> Quay lại
        </button>
      </div>
    </div>
  );
}