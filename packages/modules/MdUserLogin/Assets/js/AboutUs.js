// MdUserLogin/Assets/js/AboutUs.js
(function () {
  "use strict";

  function initScrollAnimation() {
    const aboutImage = document.querySelector(".about-image");
    if (!aboutImage) return;

    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("fade-in");
            entry.target.style.opacity = "1";
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -50px 0px" }
    );

    aboutImage.style.opacity = "0";
    observer.observe(aboutImage);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initScrollAnimation);
  } else {
    initScrollAnimation();
  }
})();
