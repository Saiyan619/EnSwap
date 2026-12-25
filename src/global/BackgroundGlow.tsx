// Flat background with a faint grid that fades out down the page.
const BackgroundGlow = () => {
  return (
    <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
      <div className="absolute inset-0 bg-grid" />
      {/* Hard amber rule along the very top */}
      <div className="absolute inset-x-0 top-0 h-[3px] bg-primary" />
    </div>
  );
};

export default BackgroundGlow;
