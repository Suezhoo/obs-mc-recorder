window.initializeTabs = function initializeTabs() {
  const tabButtons = document.querySelectorAll(".tab-button");
  const tabContents = document.querySelectorAll(".tab-content");

  tabButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const tabName = button.dataset.tab;

      tabButtons.forEach((b) => {
        b.classList.toggle("active", b.dataset.tab === tabName);
      });

      tabContents.forEach((content) => {
        content.classList.toggle("active", content.id === tabName);
      });
    });
  });
};
