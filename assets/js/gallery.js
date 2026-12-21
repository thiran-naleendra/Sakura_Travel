const filters = document.querySelectorAll("[data-filter]");
const photos = [...document.querySelectorAll("[data-category]")];
const dialog = document.querySelector("dialog");
let current;

for (const filter of filters) {
  filter.addEventListener("click", () => {
    const category = filter.dataset.filter;
    for (const button of filters) button.setAttribute("aria-pressed", button === filter);
    for (const photo of photos) {
      photo.hidden = category !== "0" && photo.dataset.category !== category;
    }
  });
}

function show(button) {
  current = button;
  const image = button.querySelector("img").cloneNode();
  image.loading = "eager";
  image.src = image.src.replace("-sm.webp", ".webp");
  dialog.querySelector("figure").replaceChildren(image);
  document.getElementById("caption").textContent = button.textContent;
  if (!dialog.open) dialog.showModal();
}

function move(step) {
  const group = photos.filter(photo => !photo.hidden);
  show(group[(group.indexOf(current) + step + group.length) % group.length]);
}

for (const photo of photos) photo.addEventListener("click", () => show(photo));
document.getElementById("prev").onclick = () => move(-1);
document.getElementById("next").onclick = () => move(1);
dialog.addEventListener("keydown", event => {
  if (event.key === "ArrowLeft") move(-1);
  if (event.key === "ArrowRight") move(1);
});
dialog.addEventListener("close", () => current.focus());
