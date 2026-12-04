try {
  if (localStorage.getItem("pharmebrid-theme") === "dark") {
    document.documentElement.classList.add("dark");
  }
} catch (error) {
  console.error("Unable to load theme preference:", error);
}
