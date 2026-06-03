// Test Layout — fullscreen-only mode, no nav chrome
export default function TestLayout({ children }) {
  return (
    <div className="test-fullscreen-guard bg-white" id="test-root">
      {children}
    </div>
  );
}
