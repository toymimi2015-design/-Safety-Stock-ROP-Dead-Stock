import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export default class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'เกิดข้อผิดพลาดที่ไม่คาดคิด',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#f4f6fa] p-6">
          <div className="max-w-md w-full rounded-xl border border-slate-200 bg-white p-6 text-center">
            <h1 className="text-lg font-semibold text-slate-900">
              ไม่สามารถโหลดข้อมูลได้ชั่วคราว
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              กรุณารีเฟรชหน้าเว็บใหม่อีกครั้ง หากยังพบปัญหาให้ตรวจสอบการเข้าสู่ระบบและการเชื่อมต่ออินเทอร์เน็ต
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
            >
              รีเฟรชหน้าเว็บ
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
