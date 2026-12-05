(function () {
  "use strict";

  function selectText(target) {
    if (typeof target.select === "function") {
      target.focus();
      target.select();
      return true;
    }

    var selection = window.getSelection && window.getSelection();
    if (!selection || !document.createRange) return false;
    target.focus();
    var range = document.createRange();
    range.selectNodeContents(target);
    selection.removeAllRanges();
    selection.addRange(range);
    return true;
  }

  function copy(button) {
    var target = document.getElementById(button.getAttribute("data-copy"));
    var status = document.getElementById(button.getAttribute("data-status"));
    var text = target.href || (typeof target.value === "string" ? target.value : target.textContent);

    function showCopied() {
      status.textContent = button.getAttribute("data-success");
    }

    function fallback() {
      try {
        if (selectText(target) && document.execCommand && document.execCommand("copy")) {
          showCopied();
          button.focus();
          return;
        }
      } catch (error) {
        // The text remains available for the browser's selection controls.
      }

      status.textContent = "Copy is unavailable here. Touch and hold the text or select it to copy.";
    }

    if (!text) {
      status.textContent = "Enter text to copy.";
      return;
    }

    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      try {
        navigator.clipboard.writeText(text).then(showCopied, fallback);
        return;
      } catch (error) {
        // Some embedded browsers expose the API but block writes.
      }
    }

    fallback();
  }

  var address = document.getElementById("share-address");
  if (address) {
    address.textContent = address.href;
    address.tabIndex = 0;
  }

  var buttons = document.querySelectorAll("[data-copy]");
  for (var index = 0; index < buttons.length; index += 1) {
    buttons[index].hidden = false;
    buttons[index].addEventListener("click", function () {
      copy(this);
    });
  }

  var note = document.getElementById("note-text");
  if (note) {
    note.addEventListener("input", function () {
      note.setCustomValidity("");
      document.getElementById("create-status").textContent = "";
    });
    note.form.addEventListener("submit", function (event) {
      if (!note.value.trim()) {
        event.preventDefault();
        note.setCustomValidity("Enter some text or a link.");
        note.reportValidity();
      }
    });
  }
}());
