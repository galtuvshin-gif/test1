import React from 'react';
import { AlertTriangle, RotateCw } from 'lucide-react';
import { DMP_IMAGES } from '../data/defaultReportData';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = error.message || 'Системийн алдаа гарлаа.';
    try {
      const parsed = JSON.parse(error.message) as {
        error?: string;
        operationType?: string;
      };
      if (parsed?.error) {
        if (parsed.error.toLowerCase().includes('permission')) {
          readable =
            'Өгөгдлийн санд хандах эрх хүрэлцэхгүй эсвэл нэвтрэлт баталгаажаагүй байна.';
        } else {
          readable = parsed.error;
        }
      }
    } catch {
      // Plain error message
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F4F6F9] dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden shadow-sm">
            <div className="h-1.5 bg-[#0B2240] dark:bg-indigo-500" />
            <div className="p-6 space-y-4">
              <img
                src={DMP_IMAGES.logoColor}
                alt="Дарханы Төмөрлөгийн Үйлдвэр"
                className="h-7 w-auto object-contain dark:hidden"
              />
              <img
                src={DMP_IMAGES.logoWhite}
                alt="Дарханы Төмөрлөгийн Үйлдвэр"
                className="h-7 w-auto object-contain hidden dark:block"
              />
              <div className="flex items-start gap-3">
                <div className="p-2 bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900/70 rounded-md shrink-0">
                  <AlertTriangle className="w-5 h-5 text-red-700 dark:text-red-400" />
                </div>
                <div>
                  <h1 className="text-base font-bold text-[#0B2240] dark:text-slate-100">
                    Хандалт эсвэл өгөгдлийн алдаа
                  </h1>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                    {this.state.message}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#0B2240] hover:bg-[#132F54] dark:bg-indigo-600 dark:hover:bg-indigo-500 rounded-md cursor-pointer"
              >
                <RotateCw className="w-4 h-4" />
                <span>Дахин ачаалах</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
