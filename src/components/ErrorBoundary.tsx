import React from "react";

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
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || "Unexpected rendering error.",
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error("Workbench ErrorBoundary caught error:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F4F1EC] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-rose-300 rounded-md p-6 space-y-3">
            <h2 className="text-base font-semibold text-[#0A2540]">
              Workbench Recovery Notice
            </h2>
            <p className="text-xs text-[#687786]">
              An operational or persistence error occurred while updating records. Review details below and reload.
            </p>
            <pre className="p-3 bg-[#F4F1EC] border border-[#E1E5E8] rounded text-[11px] font-mono text-rose-900 overflow-x-auto whitespace-pre-wrap">
              {this.state.message}
            </pre>
            <button
              onClick={() => this.setState({ hasError: false, message: "" })}
              className="px-4 py-2 rounded bg-[#0A2540] text-white text-xs font-medium hover:bg-[#173C5B]"
            >
              Restore Workspace View
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
