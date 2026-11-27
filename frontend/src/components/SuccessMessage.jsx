function SuccessMessage({ message }) {
  if (!message) {
    return null;
  }

  return <div className="alert alert-success">{message}</div>;
}

export default SuccessMessage;
