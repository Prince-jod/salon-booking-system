function Loader({ text }) {
  return (
    <div className="loader">
      <div className="spinner"></div>
      <p>{text || 'Loading...'}</p>
    </div>
  );
}

export default Loader;
