import React from 'react';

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
    return {
      hasError: true,
      message: error?.message || 'Terjadi kesalahan tak terduga pada aplikasi.',
    };
  }

  render() {
    if (this.state.hasError) {
      let friendly = this.state.message;
      if (friendly.includes('permission') || friendly.includes('insufficient')) {
        friendly =
          'Akses data tidak diizinkan atau sesi autentikasi perlu diperbarui. Silakan muat ulang atau masuk kembali.';
      }
      return (
        <div className="min-h-screen flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#f5cee0] rounded-2xl p-6 shadow-sm">
            <h2 className="text-lg font-bold text-[#1f2937] mb-2">
              Terjadi Gangguan pada Aplikasi
            </h2>
            <p className="text-sm text-[#64748b] mb-4">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-xl bg-[#e88bb5] hover:bg-[#d974a2] text-white text-sm font-semibold cursor-pointer"
            >
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
