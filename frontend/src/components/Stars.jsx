// Shows a rating like ★★★★☆
function Stars({ rating }) {
  let text = '';

  for (let i = 1; i <= 5; i++) {
    if (i <= rating) {
      text = text + '★';
    } else {
      text = text + '☆';
    }
  }

  return <span className="stars">{text}</span>;
}

export default Stars;
