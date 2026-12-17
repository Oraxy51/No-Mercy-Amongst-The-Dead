// Sprite Loader with Automatic Procedural Pixel-Art Fallback
// Drop custom PNGs in assets/sprites/ (e.g. rhea.png, seymour.png, shambler.png, lurker.png)
window.NM_SPRITES = {
  images: {},
  init() {
    const names = ["rhea", "seymour", "shambler", "lurker"];
    names.forEach(n => {
      const img = new Image();
      img.src = `assets/sprites/${n}.png`;
      img.onload = () => { this.images[n] = img; };
    });
  },
  drawUnit(ctx, unit, px, py, size, isHero) {
    const key = isHero ? unit.id : unit.type.toLowerCase();
    if (this.images[key]) {
      ctx.drawImage(this.images[key], px + 2, py + 2, size - 4, size - 4);
      return;
    }
    // Crisp GBA-inspired procedural fallback silhouette
    const cx = px + size / 2;
    const cy = py + size / 2;
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.beginPath();
    ctx.ellipse(cx, py + size - 8, size * 0.32, size * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = isHero ? unit.color : (unit.type === "Lurker" ? "#9333ea" : "#65a30d");
    ctx.strokeStyle = "#0b0f14";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy - 2, size * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#fff";
    ctx.font = `bold ${Math.floor(size * 0.32)}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(isHero ? unit.name[0] : (unit.type === "Lurker" ? "L" : "Z"), cx, cy - 2);
  }
};