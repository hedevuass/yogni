// noinspection JSCheckFunctionSignatures

import { Helper } from "./helper.js";

let photoRemoved = false;

const reqStatusMap = {
  invoice_sent: { text: "Отправлен счет", cls: "text-primary" },
  paid: { text: "Оплачена", cls: "text-success" },
  unpaid: { text: "Не оплачена", cls: "text-warning" },
};
const reqStatusClasses =
  "text-primary text-success text-warning text-secondary text-muted text-danger text-dark";

let Specialists = {
  selectors: {
    pageSelector: "#specialistPage",
    modalAddSelector: "#modalAddSpecialist",
    photoSelector: "#input-photo",
    photoSelectorEmployee: "#input-photo-employee",
    documentFileInput: ".document-file-input",
    employeeFileInput: ".employee-file-input",
    documentPreview: ".document-preview",
    employeePreview: ".employee-preview",
    uploadTrigger: ".upload-trigger",
    uploadEmployeeTrigger: ".upload-employee-btn",
    pageDescriptionSelector: "#input-page-discription",
    companyFieldsSelector: "#companyFields",
    universityField: "#universityField",
    companyContentSelector: "#content-company-id",
    companyTabSelector: "#tab-company",
    classificationSelect: "#input-classification_id",
  },
  start: function () {
    $("#specialists").dataTable({
      autoWidth: false,
      language: Helper.dataTableLanguage(),
      iDisplayLength: 50,
      processing: true,
      serverSide: true,
      serverMethod: "post",
      ajax: {
        url: "actions/specialist/get_specialists.php",
      },
      order: [[0, "desc"]],
      columns: [
        { data: "id" },
        { data: "photo" },
        {
          data: "name",
          createdCell: function (td, cellData, rowData, row, col) {
            $(td).addClass("name-cell"); // добавляем класс
            $(td).css({
              "max-width": "150px",
              "white-space": "normal",
              "word-break": "break-word",
              width: "15%",
            });
          },
        },
        {
          data: "email",
          createdCell: function (td, cellData, rowData, row, col) {
            $(td).addClass("email-cell"); // добавляем класс
            $(td).css({
              "max-width": "150px",
              "white-space": "normal",
              "word-break": "break-word",
            });
          },
        },
        { data: "phone" },
        { data: "classification" },
        { data: "city" },
        { data: "rating" },
        { data: "computed_rating" },
        {
          data: "registered_at",
          searchable: false,
          createdCell: function (td, cellData, rowData, row, col) {
            $(td).css({
              "max-width": "150px",
              "white-space": "nowrap",
            });
          },
        },
        {
          data: "active",
          searchable: false,
          createdCell: function (td, cellData, rowData, row, col) {
            $(td).css({
              "max-width": "150px",
              "white-space": "nowrap",
            });
          },
        },

        { data: "action", searchable: false },
      ],
    });

    $("#deleted-specialists").dataTable({
      autoWidth: false,
      language: Helper.dataTableLanguage(),
      iDisplayLength: 50,
      processing: true,
      serverSide: true,
      serverMethod: "post",
      ajax: {
        url: "actions/specialist/get_deleted_specialists.php",
      },
      order: [[0, "desc"]],
      columns: [
        { data: "id" },
        { data: "photo" },
        {
          data: "name",
          createdCell: function (td, cellData, rowData, row, col) {
            $(td).addClass("name-cell"); // добавляем класс
            $(td).css({
              "max-width": "150px",
              "white-space": "normal",
              "word-break": "break-word",
              width: "15%",
            });
          },
        },
        {
          data: "email",
          createdCell: function (td, cellData, rowData, row, col) {
            $(td).addClass("email-cell"); // добавляем класс
            $(td).css({
              "max-width": "150px",
              "white-space": "normal",
              "word-break": "break-word",
            });
          },
        },
        { data: "phone" },
        { data: "classification" },
        { data: "city" },
        { data: "rating" },
        { data: "computed_rating" },
        {
          data: "registered_at",
          searchable: false,
          createdCell: function (td, cellData, rowData, row, col) {
            $(td).css({
              "max-width": "150px",
              "white-space": "nowrap",
            });
          },
        },
        {
          data: "active",
          searchable: false,
          createdCell: function (td, cellData, rowData, row, col) {
            $(td).css({
              "max-width": "150px",
              "white-space": "nowrap",
            });
          },
        },

        { data: "action", searchable: false },
      ],
    });

    this.bindEvents();
    this.handleClassificationChange();

    $(this.selectors.pageSelector).on("click", ".delete", Specialists.delete);
    $(this.selectors.pageSelector).on(
      "click",
      ".modalAdd",
      Specialists.modalAdd
    );
    $(this.selectors.pageSelector).on(
      "change",
      this.selectors.photoSelector,
      (e) => Helper.uploadImage(".avatar", e)
    );
    $(this.selectors.pageSelector).on(
      "change",
      this.selectors.photoSelectorEmployee,
      (e) => Helper.uploadImage(".avatar-employee", e)
    );
    /* $(this.selectors.pageSelector).on(
      "input",
      "#input-phone",
      Helper.validationPhone
    ); */
    $(this.selectors.pageSelector).on(
      "input",
      "#input-password",
      Helper.validationPassword
    );
    $(this.selectors.pageSelector).on(
      "change",
      "#input-classification_id",
      Specialists.classification
    );
    $(this.selectors.pageSelector).on(
      "click",
      "#specialistAdd",
      Specialists.add
    );
    $(this.selectors.pageSelector).on(
      "click",
      ".connect",
      Specialists.promoAdd
    );
    $(this.selectors.pageSelector).on(
      "click",
      ".disconnect",
      Specialists.promoDelete
    );
    // Редактирование запросов
    $(this.selectors.pageSelector).on(
      "click",
      ".manage-request",
      Specialists.manageRequest
    );
    $(this.selectors.pageSelector).on(
      "click",
      ".connect-service",
      Specialists.connectService
    );

    $(this.selectors.pageSelector).on(
      "click",
      ".toggle-pro-photo-details",
      function () {
        var requestId = $(this).data("request-id");
        $("#pro-photo-request-details-" + requestId).toggle();
      }
    );

    // Обработчик для массового открытия/закрытия
    let allProPhotoVisible = false;

    $(this.selectors.pageSelector).on(
      "click",
      "#toggle-all-pro-photo",
      function (e) {
        e.preventDefault();
        allProPhotoVisible = !allProPhotoVisible;

        $(".card-body[id^='pro-photo-request-details-']").each(function () {
          $(this).toggle(allProPhotoVisible);
        });

        $(this).text(allProPhotoVisible ? "(скрыть все)" : "(развернуть все)");
      }
    );

    const $page = $(this.selectors.pageSelector);

    // ===== Вкладка «Заявки» =====
    const reqRoot = (el) => $(el).closest(".requests-section");
    Specialists.updateReqControls($(".requests-section"));

    // раскрытие деталей
    $page.on("click", ".toggle-req-details", function () {
      $("#req-details-" + $(this).data("request-id")).toggleClass("d-none");
      Specialists.syncMonthToggle($(this).closest(".req-month"));
    });

    // «развернуть все» / «скрыть все» в рамках месяца (только видимые заявки)
    $page.on("click", ".req-toggle-month", function (e) {
      e.preventDefault();
      const $link = $(this);
      const $month = $link.closest(".req-month");
      const $bodies = $month.find(
        ".req-item:not(.d-none) .card-body[id^='req-details-']"
      );

      const open = $bodies.filter(".d-none").length > 0;
      $bodies.toggleClass("d-none", !open);
      if (open) {
        $link.text("(свернуть все)");
      } else {
        $link.text("(развернуть все)");
      }

      Specialists.syncMonthToggle($month);
    });

    // сброс периода: календарь очищается и показываются все заявки
    $page.on("click", "#req-period-clear", function () {
      const picker = $("#req-period")[0]?._flatpickr;
      if (picker) picker.clear();
    });

    // выбрать все / сбросить в рамках месяца (только видимые)
    $page.on("click", ".req-select-all, .req-reset", function (e) {
      e.preventDefault();
      const check = $(this).hasClass("req-select-all");
      const $root = reqRoot(this);

      // Ищем чекбоксы среди всех видимых записей во всех месяцах
      $root.find(".req-item:not(.d-none) .req-check").prop("checked", check);

      Specialists.updateReqButtons($root);
    });

    $page.on("change", ".req-check", function () {
      Specialists.updateReqButtons(reqRoot(this));
    });

    // фильтр по статусу
    $page.on("change", "#spec-req-filter", function () {
      Specialists.applyReqFilters(reqRoot(this));
    });

    // календарь инициализируем при показе вкладки (контент попапа мог подгрузиться позже)
    $(document).on("shown.bs.tab", "#tab-requests", function () {
      const $root = $("#content-requests .requests-section");
      Specialists.initReqPeriod($root);
      Specialists.updateReqControls($root);
    });

    $page.on("click", ".req-invoice", this.requestsInvoiceOpen);
    $(document).on(
      "submit",
      "#requests-invoice-form",
      this.requestsInvoiceSubmit
    );

    $page.on("click", ".req-action", this.requestsApplyStatus);

    $(this.selectors.pageSelector).on(
      "click",
      ".toggle-banner-details",
      function () {
        var bannerId = $(this).data("banner-id");
        $("#banner-details-" + bannerId).toggle();
      }
    );

    $(this.selectors.pageSelector).on(
      "change",
      ".js-equipment-checkbox",
      function () {
        let container = $(this).closest(".card");

        // Считаем выбранные чекбоксы по категориям внутри текущей карточки
        let amenitiesCount = container.find(
          ".js-equipment-checkbox[data-category='amenity']:checked"
        ).length;
        let equipmentCount = container.find(
          ".js-equipment-checkbox[data-category='equipment']:checked"
        ).length;

        // Мгновенно обновляем цифры в шапке
        container.find(".js-amenities-count").text(amenitiesCount);
        container.find(".js-equipment-count").text(equipmentCount);

        // Вспомогательная функция склонения числительных на JS
        const getDeclension = (number, titles) => {
          const cases = [2, 0, 1, 1, 1, 2];
          return titles[
            number % 100 > 4 && number % 100 < 20
              ? 2
              : cases[Math.min(number % 10, 5)]
          ];
        };

        let footer = container.find(".js-equipment-footer");

        // Обновляем текст и стили подвала карточки
        if (amenitiesCount > 0 || equipmentCount > 0) {
          let amWord = getDeclension(amenitiesCount, [
            "удобство",
            "удобства",
            "удобств",
          ]);
          let eqWord = getDeclension(equipmentCount, [
            "оборудование",
            "оборудования",
            "оборудования",
          ]);

          footer
            .removeClass("text-danger")
            .addClass("text-success")
            .text(
              `Выбрано ${amenitiesCount} ${amWord}, ${equipmentCount} ${eqWord}`
            );
        } else {
          footer
            .removeClass("text-success")
            .addClass("text-danger")
            .text("Удобства и оборудование не выбраны");
        }
      }
    );

    $(this.selectors.pageSelector).on(
      "click",
      "#content-gallery .admin-gallery-item .upload-avatar-add",
      function (e) {
        e.preventDefault();
        // Находим скрытый input именно внутри этого слота и имитируем клик по нему
        $(this)
          .closest(".admin-gallery-item")
          .find('input[type="file"]')
          .trigger("click");
      }
    );

    // 2. Локальное превью при выборе файла (срабатывает сразу после выбора)
    $(this.selectors.pageSelector).on(
      "change",
      ".admin-gallery-item input[type='file']",
      function (e) {
        const file = e.target.files[0];
        const $slot = $(this).closest(".admin-gallery-item");
        const $container = $slot.find(".image-container");

        if (file) {
          // Валидация формата на лету
          const allowedExtensions = ["jpg", "jpeg", "png", "heic", "jfif"];
          const fileExtension = file.name.split(".").pop().toLowerCase();

          if (!allowedExtensions.includes(fileExtension)) {
            alert("Допустимы только форматы: JPG, JPEG, PNG, HEIC, JFIF");
            $(this).val(""); // сбрасываем input
            return false;
          }

          const reader = new FileReader();
          reader.onload = function (event) {
            // Устанавливаем локальное превью как инлайн background-image
            $container.css("background-image", `url('${event.target.result}')`);
          };
          reader.readAsDataURL(file);

          $slot.find(".existing-photo-input").val("");

          // Если это была замена аватарки (слот с индексом 0)
          if ($slot.hasClass("avatar-slot")) {
            photoRemoved = false;
          }
        }
      }
    );

    // 3. Удаление фотографии из слота (Крестик)
    $(this.selectors.pageSelector).on(
      "click",
      "#content-gallery .admin-gallery-item .upload-avatar-delete",
      function (e) {
        e.preventDefault();
        const $slot = $(this).closest(".admin-gallery-item");

        if ($slot.hasClass("avatar-slot")) {
          // --- УДАЛЕНИЕ АВАТАРКИ ---

          // Ищем первый слот галереи, в котором есть хоть что-то (файл или старое фото)
          const $gallerySlots = $(
            "#content-gallery .admin-gallery-grid .admin-gallery-item"
          ).not(".avatar-slot");
          let $firstActiveGallery = $gallerySlots
            .filter(function () {
              return (
                this.querySelector('input[type="file"]')?.files?.[0] ||
                this.querySelector(".existing-photo-input")?.value
              );
            })
            .first();

          if ($firstActiveGallery.length > 0) {
            // Рокировка: переносим данные из первой фотки галереи в аватар
            const galleryFile =
              $firstActiveGallery.find('input[type="file"]')[0]?.files?.[0];
            const galleryExisting = $firstActiveGallery
              .find(".existing-photo-input")
              .val();
            const galleryBg = $firstActiveGallery
              .find(".image-container")
              .css("background-image");

            // 1. Записываем данные в аватар
            $slot.find(".image-container").css("background-image", galleryBg);
            $slot.find(".existing-photo-input").val(galleryExisting);

            if (galleryFile) {
              // Переносим сам файл в input аватара через DataTransfer
              const dataTransfer = new DataTransfer();
              dataTransfer.items.add(galleryFile);
              $slot.find('input[type="file"]')[0].files = dataTransfer.files;
            } else {
              $slot.find('input[type="file"]').val("");
            }

            photoRemoved = false; // Аватар заместился, значит он не удален полностью

            // 2. Теперь сдвигаем всю галерею влево, чтобы убрать «дыру»
            // Для этого просто очищаем тот слот, который мы забрали, и запускаем визуальный сдвиг
            $firstActiveGallery
              .find(".image-container")
              .css("background-image", "");
            $firstActiveGallery.find('input[type="file"]').val("");
            $firstActiveGallery.find(".existing-photo-input").val("");

            // Функция сдвига (схлопывания пустот в галерее)
            shiftGallerySlots();
          } else {
            // Если галерея пуста, просто удаляем аватарку как обычно
            $slot.find(".image-container").css("background-image", "");
            $slot.find('input[type="file"]').val("");
            $slot.find(".existing-photo-input").val("");
            $(".avatar").attr("src", "/assets/img/cabinet/gray-circle.svg"); // Заглушка
            photoRemoved = true;
          }
        } else {
          // --- ОБЫЧНОЕ УДАЛЕНИЕ ФОТКИ ИЗ ГАЛЕРЕИ ---
          // Она просто стирается в своем слоте и не трогает аватар
          $slot.find(".image-container").css("background-image", "");
          $slot.find('input[type="file"]').val("");
          $slot.find(".existing-photo-input").val("");

          // Дополнительно: сдвигаем оставшиеся фотки галереи влево, чтобы не было пустых дыр посередине
          shiftGallerySlots();
        }
      }
    );

    // Вспомогательная функция, которая схлопывает пустые места в галерее
    function shiftGallerySlots() {
      const $gallerySlots = $(
        "#content-gallery .admin-gallery-grid .admin-gallery-item"
      ).not(".avatar-slot");

      let activeData = [];
      $gallerySlots.each(function () {
        const file = $(this).find('input[type="file"]')[0]?.files?.[0];
        const existing = $(this).find(".existing-photo-input").val();
        const bg = $(this).find(".image-container").css("background-image");

        if (file || existing) {
          activeData.push({ file: file, existing: existing, bg: bg });
        }
      });

      $gallerySlots.each(function (i) {
        const $current = $(this);
        if (activeData[i]) {
          $current
            .find(".image-container")
            .css("background-image", activeData[i].bg);
          $current.find(".existing-photo-input").val(activeData[i].existing);

          if (activeData[i].file) {
            const dataTransfer = new DataTransfer();
            dataTransfer.items.add(activeData[i].file);
            $current.find('input[type="file"]')[0].files = dataTransfer.files;
          } else {
            $current.find('input[type="file"]').val("");
          }
        } else {
          $current.find(".image-container").css("background-image", "");
          $current.find('input[type="file"]').val("");
          $current.find(".existing-photo-input").val("");
        }
      });
    }

    $(document).on(
      "click",
      "#content-rooms .admin-gallery-item .upload-avatar-add",
      function (e) {
        e.preventDefault();
        $(this)
          .closest(".admin-gallery-item")
          .find('input[type="file"]')
          .trigger("click");
      }
    );

    // 2. Превью выбранного файла
    $(document).on(
      "change",
      "#content-rooms .admin-gallery-item input[type='file']",
      function (e) {
        const file = e.target.files[0];
        const $slot = $(this).closest(".admin-gallery-item");
        const $container = $slot.find(".image-container");

        if (!file) return;

        const allowedExtensions = ["jpg", "jpeg", "png", "heic", "jfif"];
        const fileExtension = file.name.split(".").pop().toLowerCase();

        if (!allowedExtensions.includes(fileExtension)) {
          alert("Допустимы только форматы: JPG, JPEG, PNG, HEIC, JFIF");
          $(this).val("");
          return false;
        }

        const reader = new FileReader();
        reader.onload = function (event) {
          $container.css("background-image", `url('${event.target.result}')`);
        };
        reader.readAsDataURL(file);

        $slot.find(".existing-photo-input").val("");
      }
    );

    // 3. Удаление фото — схлопывает пустоты ТОЛЬКО внутри своего зала
    $(document).on(
      "click",
      "#content-rooms .admin-gallery-item .upload-avatar-delete",
      function (e) {
        e.preventDefault();
        const $slot = $(this).closest(".admin-gallery-item");

        $slot.find(".image-container").css("background-image", "");
        $slot.find('input[type="file"]').val("");
        $slot.find(".existing-photo-input").val("");

        shiftRoomPhotoSlots($slot.closest(".admin-gallery-grid"));
      }
    );

    // Схлопывание пустых слотов внутри конкретного зала (принимает именно тот .admin-gallery-grid, где кликнули)
    function shiftRoomPhotoSlots($grid) {
      const $slots = $grid.find(".admin-gallery-item");

      let activeData = [];
      $slots.each(function () {
        const file = $(this).find('input[type="file"]')[0]?.files?.[0];
        const existing = $(this).find(".existing-photo-input").val();
        const bg = $(this).find(".image-container").css("background-image");

        if (file || existing) {
          activeData.push({ file: file, existing: existing, bg: bg });
        }
      });

      $slots.each(function (i) {
        const $current = $(this);
        if (activeData[i]) {
          $current
            .find(".image-container")
            .css("background-image", activeData[i].bg);
          $current.find(".existing-photo-input").val(activeData[i].existing);

          if (activeData[i].file) {
            const dataTransfer = new DataTransfer();
            dataTransfer.items.add(activeData[i].file);
            $current.find('input[type="file"]')[0].files = dataTransfer.files;
          } else {
            $current.find('input[type="file"]').val("");
          }
        } else {
          $current.find(".image-container").css("background-image", "");
          $current.find('input[type="file"]').val("");
          $current.find(".existing-photo-input").val("");
        }
      });
    }

    // Показ всех скрытых запросов и переключение текста кнопки
    $(document).on("click", ".show-all-requests", function () {
      var bannerId = $(this).data("banner-id");
      var hiddenItems = $(".hidden-request-" + bannerId);
      hiddenItems.slideToggle();
      var btn = $(this);
      if (btn.text().trim().startsWith("Показать")) {
        btn.text("Скрыть");
      } else {
        btn.text("Показать все (" + hiddenItems.length + ")");
      }
    });

    $(document).on("click", ".show-all-journal-requests", function () {
      var id = $(this).data("journal-id");
      var items = $(".hidden-journal-" + id);
      items.slideToggle();
      var btn = $(this);
      btn.text(
        btn.text().trim().startsWith("Показать")
          ? "Скрыть"
          : "Показать все (" + items.length + ")"
      );
    });

    $(document).on("click", ".toggle-journal-details", function () {
      var journalId = $(this).data("journal-id");
      $("#journal-details-" + journalId).toggle();
    });

    $(this.selectors.pageSelector).on(
      "click",
      ".mark-pro-photo-done",
      function () {
        let requestId = $(this).data("request-id"); // Получаем ID записи

        // Показываем диалоговое окно для подтверждения
        if (
          !confirm("Вы уверены, что хотите отметить PRO-фото как 'Проведена'?")
        ) {
          return; // Если пользователь нажал "Отмена", ничего не делаем
        }

        $.ajax({
          type: "POST",
          url: "actions/update_status.php",
          data: {
            table: "dt_pro_photo_list", // Указываем нужную таблицу
            id: requestId, // ID записи
            status: 0, // Новый статус (moderation = 0)
          },
          success: function (response) {
            let res = JSON.parse(response);
            if (res.success) {
              location.reload(); // Перезагружаем страницу при успехе
            } else {
              alert("Ошибка: " + res.error);
            }
          },
          error: function () {
            alert("Ошибка запроса. Попробуйте позже.");
          },
        });
      }
    );

    // Для архивных размещений
    // Индивидуальное раскрытие архива
    $(this.selectors.pageSelector).on("click", ".toggle-archive", function () {
      var archiveId = $(this).data("archive-id");
      $("#archive-details-" + archiveId).toggle();
    });

    // Массовое раскрытие/скрытие архива
    let allArchiveVisible = false;

    $(this.selectors.pageSelector).on(
      "click",
      "#toggle-all-archive",
      function (e) {
        e.preventDefault();
        allArchiveVisible = !allArchiveVisible;

        $(".card-body[id^='archive-details-']").each(function () {
          $(this).toggle(allArchiveVisible);
        });

        $(this).text(allArchiveVisible ? "(скрыть все)" : "(развернуть все)");
      }
    );

    $(document).on("click", ".delete-service-btn", function () {
      // Получаем родительский элемент, который представляет услугу
      var serviceRow = $(this).closest(".service-row");

      // Удаляем строку из DOM
      serviceRow.remove();
    });

    let newDocumentCounter = 0;

    $(document).on("click", "#add-document-btn", function () {
      let maxKey = -1;
      $("#documents-container [data-document]").each(function () {
        let key = parseInt($(this).attr("data-document"));
        if (!isNaN(key) && key > maxKey) {
          maxKey = key;
        }
      });

      const nextKey = maxKey + 1;

      const newDocumentHtml = `
      <div class="row align-items-center mb-3" data-document="${nextKey}">
        <div class="col-7">
          <label class="form-label">Название акции</label>
          <input type="text" name="documents[${nextKey}][name]" class="form-control">
        </div>
        <div style="width:28%;flex: 0 0 auto;">
          <label class="form-label">Файл</label>
          <input type="file" name="documents[${nextKey}][file]" class="form-control">
        </div>
        <div style="margin-top:30px;" class="col-1 d-flex align-items-end">
          <button type="button" class="btn btn-sm btn-danger delete-document-btn me-2">Удалить</button>
        </div>
      </div>
      <hr>
      `;

      $("#documents-container").append(newDocumentHtml);
    });

    // Удаление документа + hr
    $(document).on("click", ".delete-document-btn", function () {
      const row = $(this).closest(".row");
      const hr = row.next("hr");
      row.remove();
      hr.remove();
    });

    let newRoomCounter = 0;

    $(document).on("click", "#admin-add-room-btn", function () {
      const newKey = "new_" + newRoomCounter++;

      let photoSlots = "";
      for (let i = 0; i < 4; i++) {
        photoSlots += `
      <div class="admin-gallery-item gallery-slot">
        <div class="image-container">
          <div class="upload-avatar">
            <button type="button" class="upload-avatar-add" title="Добавить фото"></button>
            <button type="button" class="upload-avatar-delete" title="Удалить фото"></button>
          </div>
        </div>
        <input type="file" style="display: none" name="rooms[${newKey}][photos][${i}]"
               id="input-room-${newKey}-${i}" accept="image/jpeg, image/png">
        <input type="hidden" name="rooms[${newKey}][existing_photos][${i}]" class="existing-photo-input" value="">
      </div>`;
      }

      const newRoomHtml = `
    <div class="admin-room-block" data-room-index="${newKey}">

      <div class="admin-room-header">
        <div class="admin-room-field">
          <label class="admin-room-label">Название зала</label>
          <input type="text" class="form-control admin-room-name-input col-9" name="rooms[${newKey}][name]" maxlength="65" placeholder="">
        </div>
        <button type="button" class="btn btn-danger admin-room-delete-btn">Удалить</button>
      </div>

      <div class="admin-gallery-grid">${photoSlots}</div>

    </div>
  `;

      $("#admin-rooms-list").append(newRoomHtml);
    });

    // Удаление зала
    $(document).on("click", ".admin-room-delete-btn", function () {
      $(this).closest(".admin-room-block").remove();
    });

    $(document).ready(function () {
      let urlParams = new URLSearchParams(window.location.search);
      let specialistId = parseInt(urlParams.get("id"), 10); // Преобразуем в целое число
      let tab = urlParams.get("tab");

      // Проверяем, что specialistId больше нуля
      if (specialistId > 0) {
        // Открываем модалку с нужной вкладкой
        $.ajax({
          type: "POST",
          url: "actions/specialist/get_modal.php",
          dataType: "json",
          data: { id: specialistId },
          success: function (json) {
            $("#specialistPage").append(json.code);
            $("#modalAddSpecialist").modal("show");
            Specialists.initTinyMCE();
            Specialists.initModalListeners();
            Specialists.handleClassificationChange();
            setTimeout(() => {
              $("#tab-" + tab).trigger("click");
            }, 300);
          },
        });
      }
    });
    $(document).on("click", ".button_close, .btn-close", function () {
      const newUrl =
        window.location.protocol +
        "//" +
        window.location.host +
        window.location.pathname;
      history.replaceState(null, "", newUrl);
    });

    $(document).on("click", ".delete-review", function () {
      let reviewId = $(this).data("id");
      Specialists.deleteReview(reviewId, $(this).closest(".review"));
    });

    $(document).on("click", this.selectors.uploadTrigger, function () {
      $(this).siblings(Specialists.selectors.documentFileInput).click();
    });

    $(document).on("click", this.selectors.uploadEmployeeTrigger, function () {
      $(this).siblings(Specialists.selectors.employeeFileInput).click();
    });

    // Обработка изменения файла в инпуте
    $(document).on("change", this.selectors.documentFileInput, function (e) {
      const fileInput = $(this); // Сохраняем текущий input
      const preview = fileInput.siblings(Specialists.selectors.documentPreview);
      Specialists.previewFile(preview, e.target.files[0], fileInput); // Передаем fileInput
    });

    $(document).on("change", this.selectors.employeeFileInput, function (e) {
      const fileInput = $(this);
      const preview = fileInput
        .closest(".row")
        .find(Specialists.selectors.employeePreview);
      Specialists.previewFile(preview, e.target.files[0], fileInput);
    });

    function doConnectService(payload, $btn, successCallback) {
      return $.ajax({
        type: "POST",
        url: "actions/specialist/connect_service.php",
        data: payload,
        beforeSend: function () {
          if ($btn) $btn.prop("disabled", true).text("Подключение…");
        },
        success: function (response) {
          try {
            var res =
              typeof response === "string" ? JSON.parse(response) : response;
            if (res.success) {
              if (typeof successCallback === "function") {
                successCallback(res);
              }
            } else {
              alert(res.error || "Ошибка выполнения запроса");
            }
          } catch (e) {
            console.error("Неверный формат ответа:", response);
          }
        },
        error: function (err) {
          console.error("Ошибка AJAX:", err);
        },
        complete: function () {
          if ($btn) $btn.prop("disabled", false).text("Подключить");
        },
      });
    }

    $(document).on("click", ".confirm-service", function () {
      var $promoOptions = $(this).closest(".promo-options");
      $promoOptions.hide(); // Скрываем блок
    });
    $(document).on("click", ".check-service", function () {
      var $btn = $(this);
      var $currentRow = $btn.closest(".row");
      var specialistId = $btn.data("specialist-id");
      var classificationId = $btn.data("classifications-id");
      var serviceSlug = $btn.data("service-slug");
      var blockId = $btn.data("block-id");
      var serviceType = $btn.data("service-type"); // "parent", "page" или "child"
      var serviceId = $btn.data("id");
      var isConnected = $btn.data("connected") == 1;
      var userRole = $btn.data("user-role");
      var conns = JSON.parse($btn.attr("data-connections") || "[]");
      var specialistEmail = $btn.data("email");
      var priceBlock1 = parseFloat($btn.data("service-price-1")) || 0;
      var priceBlock2 = parseFloat($btn.data("service-price-2")) || 0;
      var discount = parseFloat($btn.data("discount")) || 0;

      var discountedPriceBlock1 = discount
        ? (priceBlock1 * (1 - discount / 100)).toFixed(2)
        : priceBlock1.toFixed(2);
      var discountedPriceBlock2 = discount
        ? (priceBlock2 * (1 - discount / 100)).toFixed(2)
        : priceBlock2.toFixed(2);

      var serviceName =
        $btn.data("service-name") ||
        $currentRow.find(".col-3 strong").text().trim();

      var orderId = $btn.data("order-id") || Date.now();

      // 1) Если wrapper уже есть — просто переключаем видимость и выходим
      var $wrapper = $currentRow.next(".promo-options-wrapper");
      if ($wrapper.length) {
        $wrapper.toggle();
        return;
      }

      // 2) Собираем единый контейнер для всех conns
      var promoHtml =
        '<div class="promo-options-wrapper" style="margin-left:20px; margin-bottom:10px;">';

      conns.forEach(function (conn, i) {
        var isNew = !conn.id;
        var checkedTop = conn.sort === 1 ? "checked" : "";
        var checkedStandard = conn.sort === 2 ? "checked" : "";
        var title = $currentRow.find(".col-3.service-title").text().trim();
        var serviceName =
          serviceType === "child"
            ? 'Подраздел "' + title + '"'
            : serviceType === "parent"
            ? 'Раздел "' + title + '"'
            : title;

        // Экранируем кавычки перед вставкой в HTML
        var safeServiceName = serviceName.replace(/"/g, "&quot;");

        promoHtml +=
          '<div class="promo-options row" data-idx="' +
          i +
          '" style="margin-right:20px; margin-bottom:10px; margin-top: 20px;">' +
          '  <div class="col-12">' +
          '    <div class="card shadow-sm border-primary">' +
          '      <div class="card-body">' +
          // Радиокнопки
          '        <div class="mb-3">' +
          '          <div class="form-check form-check-inline">' +
          '            <input type="radio" class="form-check-input" ' +
          '                   id="promoTop_' +
          i +
          '" ' +
          '                   name="promoPlacement_' +
          i +
          '" ' +
          '                   value="block_top_specialists" ' +
          checkedTop +
          ">" +
          '            <label class="form-check-label" for="promoTop_' +
          i +
          '">Размещение на 1‑м месте</label>' +
          "          </div>" +
          '          <div class="form-check form-check-inline">' +
          '            <input type="radio" class="form-check-input" ' +
          '                   id="promoStd_' +
          i +
          '" ' +
          '                   name="promoPlacement_' +
          i +
          '" ' +
          '                   value="block_specialist_positions" ' +
          checkedStandard +
          ">" +
          '            <label class="form-check-label" for="promoStd_' +
          i +
          '">Стандартное размещение</label>' +
          "          </div>" +
          "        </div>" +
          // Даты
          '        <div class="mb-3">' +
          '          <label class="form-label">Дата начала:</label>' +
          '          <input type="text" class="form-control date-start" value="' +
          (conn.date_start || "") +
          '">' +
          "        </div>" +
          '        <div class="mb-3">' +
          '          <label class="form-label">Дата окончания:</label>' +
          '          <input type="text" class="form-control date-expires" value="' +
          (conn.date_expires || "") +
          '">' +
          "        </div>" +
          // Кнопки
          '        <div class="text-end d-flex gap-2 justify-content-end">';
        promoHtml +=
          '          <button type="button" class="btn btn-sm btn-success connect-service" ' +
          '                  data-idx="' +
          i +
          '" ' +
          '                  data-order-id="' +
          orderId +
          '" ' +
          '                  data-block-id="' +
          blockId +
          '" ' +
          '                  data-specialist-id="' +
          specialistId +
          '" ' +
          '                  data-classifications-id="' +
          classificationId +
          '" ' +
          '                  data-service-slug="' +
          serviceSlug +
          '" ' +
          '                  data-service-type="' +
          serviceType +
          '"' +
          '                  data-price-block-1="' +
          discountedPriceBlock1 +
          '" ' +
          '                  data-price-block-2="' +
          discountedPriceBlock2 +
          '" ' +
          '                  data-service-name="' +
          safeServiceName +
          '" ' +
          (isNew ? "" : ' data-id="' + conn.id + '"') +
          (isConnected ? "" : " disabled") +
          ">Подключить</button>";

        if (userRole == "superadmin") {
          promoHtml +=
            '          <button type="button" class="btn btn-sm btn-danger disconnect" ' +
            '                  data-type="promo" ' +
            '                  data-id="' +
            (conn.id || "") +
            '"' +
            '                  data-specialist-id="' +
            (specialistId || "") +
            '"' +
            (conn.id ? "" : " disabled") +
            ">Отключить</button>";
        }

        promoHtml +=
          '           <button type="button" class="btn btn-sm btn-primary send-invoice" ' +
          '                  data-id="' +
          serviceId +
          '" ' +
          '                  data-type="Размещение карточки в промо-блоках" ' +
          '                  data-specialist-id="' +
          specialistId +
          '" ' +
          '                  data-block-id="' +
          blockId +
          '" ' +
          '                  data-classifications-id="' +
          classificationId +
          '" ' +
          '                  data-service-slug="' +
          serviceSlug +
          '" ' +
          '                  data-service-type="' +
          serviceType +
          '" ' +
          '                  data-email="' +
          specialistEmail +
          '" ' +
          '                  data-service-price-1="' +
          discountedPriceBlock1 +
          '" ' +
          '                  data-service-price-2="' +
          discountedPriceBlock2 +
          '" ' +
          '                  data-order-id="' +
          orderId +
          '" ' +
          '                  data-service-name="' +
          safeServiceName +
          '" ' +
          (conn.id ? "" : " disabled") +
          ">" +
          "Отправить счет</button>" +
          "        </div>" +
          "      </div>" +
          "    </div>" +
          "  </div>" +
          "</div>";
      });

      promoHtml += "</div>";

      // 3) Вставляем wrapper после текущей строки
      $currentRow.after(promoHtml);

      // 4) Инициализируем flatpickr внутри wrapper
      var $newWrapper = $currentRow.next(".promo-options-wrapper");
      $newWrapper.find(".date-start, .date-expires").each(function () {
        flatpickr(this, {
          altInput: true,
          altFormat: "d.m.Y",
          dateFormat: "Y-m-d",
          locale: "ru",
          minDate: "today",
        });
      });

      // 5) Навешиваем обработчик на радио внутри wrapper
      $newWrapper
        .find('input[name^="promoPlacement_"]')
        .on("change", function () {
          var nameParts = $(this).attr("name").split("_");
          var idx = nameParts[1];
          var selectedSort = $(this).val() === "block_top_specialists" ? 1 : 2;
          var $opt = $newWrapper.find('.promo-options[data-idx="' + idx + '"]');

          $.ajax({
            type: "POST",
            url: "actions/specialist/get_occupied_entries.php",
            data: {
              id: specialistId,
              sort: selectedSort,
              service_slug: serviceSlug,
              block_id: blockId,
            },
            dataType: "json",
            success: function (response) {
              var disabledRanges = response.map(function (entry) {
                return {
                  from: new Date(entry.date_start * 1000),
                  to: new Date(entry.date_expires * 1000),
                };
              });
              $opt.find(".date-start, .date-expires").each(function () {
                var fp = this._flatpickr;
                if (fp) {
                  fp.set("disable", disabledRanges);
                  fp.set("minDate", "today");
                }
              });
            },
          });
        });
    });

    function buildConnectPayloadFrom($btn) {
      var idx = $btn.data("idx");
      var orderId = $btn.data("order-id");
      var $wrapper = $btn.closest(".promo-options-wrapper");
      var $optionsRow = $wrapper.find('.promo-options[data-idx="' + idx + '"]');

      var sortVal = $optionsRow
        .find('input[name="promoPlacement_' + idx + '"]:checked')
        .val();
      var sort = sortVal === "block_top_specialists" ? 1 : 2;

      var dateStart = $optionsRow.find(".date-start").val();
      var dateExpires = $optionsRow.find(".date-expires").val();

      var serviceTitle = $btn.closest(".row").find(".col-3").text().trim();
      var serviceType = $btn.data("service-type");
      var serviceName =
        serviceType === "child"
          ? 'Подраздел "' + serviceTitle + '"'
          : serviceType === "parent"
          ? 'Раздел "' + serviceTitle + '"'
          : serviceTitle;

      var priceBlock1 = parseFloat($btn.data("price-block-1")) || 0;
      var priceBlock2 = parseFloat($btn.data("price-block-2")) || 0;
      // считать недели включительно
      var weeks = 1;
      if (dateStart && dateExpires) {
        var startDate = new Date(dateStart),
          endDate = new Date(dateExpires),
          diff = endDate - startDate + 24 * 60 * 60 * 1000;
        weeks = Math.ceil(diff / (7 * 24 * 60 * 60 * 1000));
      }
      var baseAmount = sort === 1 ? priceBlock1 : priceBlock2;
      var amount = (baseAmount * weeks).toFixed(2);

      var payload = {
        specialist_id: $btn.data("specialist-id"),
        sort: sort,
        order_id: orderId,
        date_start: dateStart,
        date_expires: dateExpires,
        service_name: serviceName,
        amount: amount,
        service_slug: $btn.data("service-slug"),
      };
      // block_id и id, если есть
      var classId = $btn.data("classifications-id");
      if ([1, 2, 5, 6, 7].includes(classId)) payload.block_id = 1;
      else if ([3, 8].includes(classId)) payload.block_id = 2;
      else if (classId === 4) payload.block_id = 3;
      if ($btn.data("id")) payload.id = $btn.data("id");

      return payload;
    }

    $(document).on("click", ".send-invoice", function () {
      var $btn = $(this);
      var type = $btn.data("type"); // "promo" или "tariff"
      var orderId = $btn.data("order-id");

      // Сбрасываем форму
      var $form = $("#invoice-form");
      $form[0].reset();
      $form.find("input[type=hidden]").remove();
      // Дефолтные общие поля
      $form.append(`<input type="hidden" name="action" value="invoice">`);
      $form.append(`<input type="hidden" name="orderId" value="${orderId}">`);
      // Специальный флаг: при отправке из админки не менять moderation (оставить 0)
      $form.append(
        `<input type="hidden" name="dont_change_moderation" value="1">`
      );

      if (type === "tariff") {
        // === ВЕТКА ТАРИФОВ ===
        var specialistId = parseInt($btn.data("specialist-id"), 10);
        var tariffId = $btn.data("id");
        var inn = $btn.data("inn") || "";
        var price = parseFloat($btn.data("price")) || 0;
        var durationName = $btn.data("duration-checkbox"); // “duration_{id}”
        var $chk = $(`input[name="${durationName}"]:checked`);
        if (!$chk.length) {
          return alert("Пожалуйста, выберите длительность тарифа.");
        }
        var months = parseInt($chk.val(), 10);
        var dateStart = flatpickr.formatDate(new Date(), "Y-m-d");
        var dt = new Date();
        dt.setMonth(dt.getMonth() + months);
        var yyyy = dt.getFullYear(),
          mm = String(dt.getMonth() + 1).padStart(2, "0"),
          dd = String(dt.getDate()).padStart(2, "0");
        var dateEnd = `${yyyy}-${mm}-${dd}`;
        var payAmount = (price * months).toFixed(2);

        // Подставляем в модалку
        $("#service-name").val("Подключение тарифа");
        $("#period").val(months + " мес.");
        $("#place").val("");
        $("#amount").val(payAmount + " руб.");
        $("#inn").val(inn);

        // Скрытые поля
        $form.append(
          `<input type="hidden" name="service_id"    value="${tariffId}">`
        );
        $form.append(
          `<input type="hidden" name="specialistId"  value="${specialistId}">`
        );
        $form.append(
          `<input type="hidden" name="pay_amount"    value="${payAmount}">`
        );
        $form.append(
          `<input type="hidden" name="date_start"    value="${dateStart}">`
        );
        $form.append(
          `<input type="hidden" name="date_end"      value="${dateEnd}">`
        );
        $form.append(
          `<input type="hidden" name="specialist_email" value="${
            $btn.data("email") || ""
          }">`
        );
      } else if (type === "option") {
        // === ВЕТКА ОПЦИЙ ===
        var specialistId = parseInt($btn.data("specialist-id"), 10);
        var optionId = $btn.data("id");
        var price = parseFloat($btn.data("price")) || 0;
        var months = parseInt($btn.data("duration"), 10) || 1; // можно хранить в data-duration, по умолчанию 1

        var dateStart = flatpickr.formatDate(new Date(), "Y-m-d");
        var dt = new Date();
        dt.setMonth(dt.getMonth() + months);
        var yyyy = dt.getFullYear(),
          mm = String(dt.getMonth() + 1).padStart(2, "0"),
          dd = String(dt.getDate()).padStart(2, "0");
        var dateEnd = `${yyyy}-${mm}-${dd}`;

        var payAmount = (price * months).toFixed(2);

        // Подставляем в модалку
        $("#service-name").val("Подключение опции");
        $("#period").val(months + " мес.");
        $("#place").val("");
        $("#amount").val(payAmount + " руб.");
        $("#inn").val(inn);

        // Скрытые поля
        $form.append(
          `<input type="hidden" name="service_id"    value="${optionId}">`
        );
        $form.append(
          `<input type="hidden" name="specialistId"  value="${specialistId}">`
        );
        $form.append(
          `<input type="hidden" name="pay_amount"    value="${payAmount}">`
        );
        $form.append(
          `<input type="hidden" name="date_start"    value="${dateStart}">`
        );
        $form.append(
          `<input type="hidden" name="date_end"      value="${dateEnd}">`
        );
        $form.append(
          `<input type="hidden" name="specialist_email" value="${
            $btn.data("email") || ""
          }">`
        );
      } else {
        // === ВЕТКА ПРОМО ===
        $form.append(
          `<input type="hidden" name="service_name" value="${type}">`
        );
        var $promoOptions = $btn.closest(".promo-options");
        var specialistId = parseInt($btn.data("specialist-id"), 10);
        var classificationId = $btn.data("classifications-id");
        var serviceSlug = $btn.data("service-slug");
        var serviceType = $btn.data("service-type");
        var serviceName = $btn.data("service-name");
        var priceBlock1 = parseFloat($btn.data("service-price-1")) || 0;
        var priceBlock2 = parseFloat($btn.data("service-price-2")) || 0;
        var idx = $promoOptions.data("idx");
        var placement = $promoOptions
          .find(`input[name="promoPlacement_${idx}"]:checked`)
          .val();
        if (!placement) {
          return alert("Выберите тип размещения (1‑е место или стандарт).");
        }
        var placeText =
          placement === "block_top_specialists" ? "1 место" : "2‑8 место";
        var sort = placement === "block_top_specialists" ? 1 : 2;
        var dateStart =
          $promoOptions.find(".date-start").val() ||
          flatpickr.formatDate(new Date(), "Y-m-d");
        var dateExpires =
          $promoOptions.find(".date-expires").val() ||
          flatpickr.formatDate(
            new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
            "Y-m-d"
          );
        var startDate = new Date(dateStart);
        var endDate = new Date(dateExpires);
        var weeks =
          Math.ceil(
            (endDate - startDate + 24 * 60 * 60 * 1000) /
              (7 * 24 * 60 * 60 * 1000)
          ) || 1;
        var amount = ((sort === 1 ? priceBlock1 : priceBlock2) * weeks).toFixed(
          2
        );
        var period =
          flatpickr.formatDate(startDate, "d.m.Y") +
          " - " +
          flatpickr.formatDate(endDate, "d.m.Y");

        // Временная кнопка для payload
        var tempBtn = $("<button>")
          .data("service-type", serviceType)
          .data("service-slug", serviceSlug)
          .data("classifications-id", classificationId)
          .data("specialist-id", specialistId)
          .data("price-block-1", priceBlock1)
          .data("price-block-2", priceBlock2)
          .data("idx", idx)
          .data("order-id", $form.find("input[name=orderId]").val() || orderId)
          .data("date-start", dateStart)
          .data("date-expires", dateExpires);

        var payload = buildConnectPayloadFrom(tempBtn);
        payload.moderation = 0;
        payload.service_name = serviceName;
        payload.sort = sort;
        payload.service_slug = serviceSlug;
        payload.date_start = dateStart;
        payload.date_expires = dateExpires;

        // Отправляем промо‑payload сразу
        /* doConnectService(payload, null); */

        // Заполняем модалку
        $("#service-name").val("Размещение карточки в промо-блоках");
        $("#period").val(period);
        $("#place").val(placeText);
        $("#amount").val(amount + " руб.");
        $("#inn").val(inn);

        // Скрытые поля промо
        $form.append(
          `<input type="hidden" name="specialistId"   value="${specialistId}">`
        );
        $form.append(
          `<input type="hidden" name="service_slug"     value="${serviceSlug}">`
        );
        $form.append(
          `<input type="hidden" name="placement"        value="${placement}">`
        );
        $form.append(
          `<input type="hidden" name="date_start"       value="${dateStart}">`
        );
        $form.append(
          `<input type="hidden" name="date_end"     value="${dateExpires}">`
        );
        $form.append(
          `<input type="hidden" name="pay_amount"       value="${amount}">`
        );
        $form.append(
          `<input type="hidden" name="specialist_email" value="${
            $btn.data("email") || ""
          }">`
        );
      }

      // Показываем модальное окно в любом случае
      new bootstrap.Modal(document.getElementById("invoiceModal")).show();
    });

    const scheduleState = {
      copiedLessons: [],
      loadedDays: new Set(),
      weekdaysShort: ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"],
      monthsRu: [
        "Январь",
        "Февраль",
        "Март",
        "Апрель",
        "Май",
        "Июнь",
        "Июль",
        "Август",
        "Сентябрь",
        "Октябрь",
        "Ноябрь",
        "Декабрь",
      ],
    };

    function parseScheduleDate(ymd) {
      const parts = String(ymd || "")
        .split("-")
        .map(Number);
      if (parts.length === 3 && parts[0] && parts[1] && parts[2]) {
        return new Date(parts[0], parts[1] - 1, parts[2], 12);
      }
      const now = new Date();
      return new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
    }

    function formatScheduleDate(dateObj) {
      const y = dateObj.getFullYear();
      const m = String(dateObj.getMonth() + 1).padStart(2, "0");
      const d = String(dateObj.getDate()).padStart(2, "0");
      return `${y}-${m}-${d}`;
    }

    function addScheduleDays(ymd, delta) {
      const d = parseScheduleDate(ymd);
      d.setDate(d.getDate() + Number(delta || 0));
      return formatScheduleDate(d);
    }

    function mondayOfSchedule(ymd) {
      const d = parseScheduleDate(ymd);
      const diff = (d.getDay() + 6) % 7;
      d.setDate(d.getDate() - diff);
      return formatScheduleDate(d);
    }

    function formatDayTitleRu(ymd) {
      const d = parseScheduleDate(ymd);
      const wd = scheduleState.weekdaysShort[d.getDay()];
      const dd = String(d.getDate()).padStart(2, "0");
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const yyyy = d.getFullYear();
      return `${wd}, ${dd}.${mm}.${yyyy}`;
    }

    function formatMonthRangeRu(startYmd, count) {
      const { monthsRu } = scheduleState;
      const a = parseScheduleDate(startYmd);
      const b = parseScheduleDate(
        addScheduleDays(startYmd, Math.max(1, count) - 1)
      );

      if (
        a.getFullYear() === b.getFullYear() &&
        a.getMonth() === b.getMonth()
      ) {
        return `${monthsRu[a.getMonth()]} ${a.getFullYear()}`;
      }
      if (a.getFullYear() === b.getFullYear()) {
        return `${monthsRu[a.getMonth()]} – ${
          monthsRu[b.getMonth()]
        } ${a.getFullYear()}`;
      }
      return `${monthsRu[a.getMonth()]} ${a.getFullYear()} – ${
        monthsRu[b.getMonth()]
      } ${b.getFullYear()}`;
    }

    function syncLessonRowVisual($row) {
      const $statusSelect = $row.find('select[name="status"]');
      const status = String($statusSelect.val() || "");
      const isMutedStatus = status === "closed" || status === "done";
      const isOpenStatus = status === "open";
      const $content = $row.children(".flex-grow-1");

      $row.toggleClass("bg-light", isMutedStatus);
      $content.toggleClass("opacity-75", isMutedStatus);
      $content
        .find("select, input:not([type='checkbox'])")
        .toggleClass("bg-light text-muted", isMutedStatus);

      $statusSelect
        .toggleClass("text-success fw-semibold", isOpenStatus)
        .toggleClass("text-muted", isMutedStatus);

      const directionVal = String(
        $row.find('select[name="direction"]').val() || ""
      );
      const $customWrap = $row.find(".schedule-custom-title-wrap");
      $customWrap.toggleClass("d-none", directionVal !== "custom");
      if (directionVal !== "custom") {
        $customWrap.find('input[name="custom_title"]').val("");
      }
    }

    function syncToggleAllLink($section) {
      const $activeDay = $section.find(".schedule-day-content:not([hidden])");
      const $extras = $activeDay.find(".schedule-lesson-extra");
      const $toggleAll = $section.find(".schedule-toggle-all");

      if (!$extras.length) {
        $toggleAll.text("(развернуть все)");
        return;
      }

      const hasClosedExtra = $extras.filter(".d-none").length > 0;
      $toggleAll.text(hasClosedExtra ? "(развернуть все)" : "(свернуть все)");
    }

    function updateScheduleActionButtons($section) {
      const $activeDay = $section.find(".schedule-day-content:not([hidden])");
      const checkedCount = $activeDay.find(
        ".schedule-lesson-check:checked"
      ).length;
      const hasCopied = scheduleState.copiedLessons.length > 0;

      $section.find(".schedule-copy").prop("disabled", checkedCount === 0);
      $section.find(".schedule-delete").prop("disabled", checkedCount === 0);
      $section.find(".schedule-paste").prop("disabled", !hasCopied);
    }

    function sortDayLessonsByTime($dayContainer) {
      const $rows = $dayContainer.children(".schedule-lesson-row").get();
      if ($rows.length < 2) return;

      $rows.sort(function (a, b) {
        const timeA = String($(a).find('select[name="time"]').val() || "99:99");
        const timeB = String($(b).find('select[name="time"]').val() || "99:99");
        if (timeA === timeB) {
          return (
            Number($(a).attr("data-lesson-id") || 0) -
            Number($(b).attr("data-lesson-id") || 0)
          );
        }
        return timeA.localeCompare(timeB);
      });

      $rows.forEach(function (row) {
        $dayContainer.append(row);
      });
    }

    function extractLessonData($row) {
      return {
        id: Number($row.attr("data-lesson-id") || 0),
        status: String($row.find('select[name="status"]').val() || ""),
        time: String($row.find('select[name="time"]').val() || ""),
        duration: String($row.find('select[name="duration"]').val() || ""),
        direction: String($row.find('select[name="direction"]').val() || ""),
        custom_title: String(
          $row.find('input[name="custom_title"]').val() || ""
        ),
        teacher: String($row.find('select[name="teacher"]').val() || ""),
        hall: String($row.find('select[name="hall"]').val() || ""),
        level: String($row.find('select[name="level"]').val() || ""),
        expanded: !$row.find(".schedule-lesson-extra").hasClass("d-none"),
      };
    }

    function buildLessonRowFromData($section, data) {
      let $templateRow = $section.find(".schedule-lesson-row").first();
    
      if (!$templateRow.length) {
        const tpl = document.getElementById("schedule-admin-row-tpl");
        if (tpl && tpl.content && tpl.content.firstElementChild) {
          $templateRow = $(tpl.content.firstElementChild);
        }
      }
    
      if (!$templateRow.length) return $();
    
      const $row = $templateRow.clone(false);
      $row.attr("data-lesson-id", Number(data.id || 0));
      $row
        .find(".schedule-lesson-check")
        .prop("checked", false)
        .val(Number(data.id || 0));
    
      $row.find('select[name="status"]').val(String(data.status || ""));
      $row.find('select[name="time"]').val(String(data.time || ""));
      $row.find('select[name="duration"]').val(String(data.duration || ""));
      $row.find('select[name="direction"]').val(String(data.direction || ""));
      $row.find('input[name="custom_title"]').val(String(data.custom_title || ""));
      $row.find('select[name="teacher"]').val(String(data.teacher ?? ""));
      $row.find('select[name="hall"]').val(String(data.hall ?? ""));
      $row.find('select[name="level"]').val(String(data.level ?? ""));
    
      const isExpanded = Boolean(data.expanded);
      $row.find(".schedule-lesson-extra").toggleClass("d-none", !isExpanded);
      $row
        .find(".schedule-toggle-item")
        .text(isExpanded ? "Свернуть" : "Развернуть");
    
      syncLessonRowVisual($row);
      return $row;
    }
    
    function fetchScheduleDaysIfNeeded($section, startDate, daysCount) {
      const specialistId = Number($section.attr("data-specialist-id") || 0);
      let hasMissing = false;
    
      for (let i = 0; i < daysCount; i++) {
        const ymd = addScheduleDays(startDate, i);
        if (!scheduleState.loadedDays.has(ymd)) {
          hasMissing = true;
          break;
        }
      }
    
      if (!hasMissing) return Promise.resolve();
    
      const query = new URLSearchParams({
        start: startDate,
        days: String(daysCount),
        format: "json",
      });
      if (specialistId > 0) {
        query.set("specialist_id", String(specialistId));
      }
    
      return fetch(`/actions/cabinet/schedule_get.php?${query.toString()}`, {
        method: "GET",
        credentials: "same-origin",
      })
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.json();
        })
        .then((res) => {
          if (!res || !res.success || !res.days) {
            console.warn("schedule_get.php вернул пустой или ошибочный ответ:", res);
            return;
          }
    
          Object.keys(res.days).forEach((ymd) => {
            scheduleState.loadedDays.add(ymd);
            if ($section.find(`.schedule-day-content[data-date="${ymd}"]`).length) {
              return;
            }
    
            const $day = ensureDayContainer($section, ymd);
            const lessons = Array.isArray(res.days[ymd]) ? res.days[ymd] : [];
    
            lessons.forEach((item) => {
              const $row = buildLessonRowFromData($section, item);
              if ($row.length) $day.append($row);
            });
            sortDayLessonsByTime($day);
            syncEmptyDayState($day);
          });
        })
        .catch((err) => {
          console.error("Ошибка загрузки расписания:", err);
        });
    }

    function ensureDayContainer($section, ymd) {
      let $day = $section.find(`.schedule-day-content[data-date="${ymd}"]`);
      if (!$day.length) {
        $day = $(
          `<div class="schedule-day-content" data-date="${ymd}" hidden></div>`
        );
        $section.find("#schedule-lessons-list").append($day);
      }
      return $day;
    }

    function syncEmptyDayState($day) {
      const hasRows = $day.children(".schedule-lesson-row").length > 0;
      const $empty = $day.children(".schedule-empty");

      if (hasRows) {
        $empty.remove();
      } else if (!$empty.length) {
        $day.append(
          '<div class="text-muted py-4 schedule-empty">Расписание на день не заполнено.</div>'
        );
      }
    }

    function renderScheduleStrip($section) {
      const $week = $section.find(".schedule-week");
      if (!$week.length) return;

      const today = String($week.attr("data-today") || "");
      const start = String($week.attr("data-start") || "");
      const selected = String($week.attr("data-selected") || today);
      const daysCount = Number($week.attr("data-days") || 9);

      let html = "";
      for (let i = 0; i < daysCount; i++) {
        const ymd = addScheduleDays(start, i);
        const d = parseScheduleDate(ymd);
        const wd = scheduleState.weekdaysShort[d.getDay()];

        let cls = "schedule-day";
        if (ymd < today) cls += " schedule-day--past";
        else if (ymd === today) cls += " schedule-day--today";
        else cls += " schedule-day--future";
        if (ymd === selected) cls += " schedule-day--selected";

        html += `
          <button type="button" class="${cls}" data-date="${ymd}">
            <span class="schedule-day__name">${wd}</span>
            <span class="schedule-day__num">${d.getDate()}</span>
          </button>`;
      }

      $section.find(".schedule-week__days").html(html);
      $section
        .find("#schedule-month-title")
        .text(formatMonthRangeRu(start, daysCount));
    }

    function selectScheduleDay($section, ymd) {
      const $week = $section.find(".schedule-week");
      if (!$week.length || !ymd) return;

      $week.attr("data-selected", ymd);
      $section
        .find("#schedule-selected-date-title")
        .text(formatDayTitleRu(ymd));
      renderScheduleStrip($section);

      const switchToDay = function () {
        $section.find(".schedule-day-content").attr("hidden", true);
        const $target = ensureDayContainer($section, ymd);
        $target.removeAttr("hidden");
        sortDayLessonsByTime($target);
        syncEmptyDayState($target);
        syncToggleAllLink($section);
        updateScheduleActionButtons($section);
      };

      if (!scheduleState.loadedDays.has(ymd)) {
        fetchScheduleDaysIfNeeded($section, mondayOfSchedule(ymd), 7).then(
          switchToDay
        );
      } else {
        switchToDay();
      }

      const pickerEl = $section.find("#schedule-calendar-input")[0];
      if (pickerEl && pickerEl._flatpickr) {
        pickerEl._flatpickr.setDate(ymd, false);
      }
    }

    function ensureSchedulePicker($section) {
      const $calBtn = $section.find("#schedule-calendar-btn");
      if (!$calBtn.length || typeof flatpickr === "undefined") return null;

      let pickerInput = $section.find("#schedule-calendar-input")[0];
      if (!pickerInput) {
        pickerInput = document.createElement("input");
        pickerInput.type = "text";
        pickerInput.id = "schedule-calendar-input";
        pickerInput.readOnly = true;
        pickerInput.style.position = "absolute";
        pickerInput.style.opacity = "0";
        pickerInput.style.pointerEvents = "none";
        pickerInput.style.width = "1px";
        pickerInput.style.height = "1px";
        $calBtn.after(pickerInput);
      }

      if (pickerInput._flatpickr) return pickerInput._flatpickr;

      const $week = $section.find(".schedule-week");
      const initialSelected = String(
        $week.attr("data-selected") || $week.attr("data-today") || ""
      );
      const hasRu = flatpickr.l10ns && flatpickr.l10ns.ru;

      return flatpickr(pickerInput, {
        dateFormat: "Y-m-d",
        defaultDate: initialSelected || undefined,
        locale: hasRu ? "ru" : { firstDayOfWeek: 1 },
        positionElement: $calBtn[0],
        position: "below end",
        disableMobile: true,
        onChange: function (selectedDates, dateStr) {
          if (!dateStr) return;
          const monday = mondayOfSchedule(dateStr);
          const daysCount = Number($week.attr("data-days") || 9);
          const start = String($week.attr("data-start") || "");
          const end = addScheduleDays(start, daysCount - 1);

          if (dateStr < start || dateStr > end) {
            $week.attr("data-start", monday);
          }
          selectScheduleDay($section, dateStr);
        },
      });
    }

    function initScheduleBlock($section) {
      if (!$section || !$section.length) return;

      const $week = $section.find(".schedule-week");
      const initialSelected = String(
        $week.attr("data-selected") || $week.attr("data-today") || ""
      );

      $section.find(".schedule-day-content").each(function () {
        const ymd = String($(this).attr("data-date") || "");
        if (ymd) scheduleState.loadedDays.add(ymd);
        sortDayLessonsByTime($(this));
        syncEmptyDayState($(this));
        $(this)
          .find(".schedule-lesson-row")
          .each(function () {
            const $row = $(this);
            $row.find(".schedule-lesson-extra").addClass("d-none");
            $row.find(".schedule-toggle-item").text("Развернуть");
            syncLessonRowVisual($row);
          });
      });

      selectScheduleDay($section, initialSelected);
      ensureSchedulePicker($section);
    }

    $(function () {
      $(".schedule-section").each(function () {
        initScheduleBlock($(this));
      });
    });

    $(document).on(
      "shown.bs.tab",
      'button[data-bs-target="#content-schedule"]',
      function () {
        initScheduleBlock($("#content-schedule .schedule-section"));
      }
    );

    $(document).on("click", ".schedule-section .schedule-day", function (e) {
      e.preventDefault();
      const $section = $(this).closest(".schedule-section");
      const ymd = String($(this).attr("data-date") || "");
      if (ymd) selectScheduleDay($section, ymd);
    });

    $(document).on(
      "click",
      ".schedule-section .schedule-week__arrow",
      function (e) {
        e.preventDefault();
        const $section = $(this).closest(".schedule-section");
        const $week = $section.find(".schedule-week");
        const dir = Number($(this).attr("data-dir") || 0);
        if (!dir || !$week.length) return;
    
        const currentStart = String($week.attr("data-start") || "");
        const daysCount = Number($week.attr("data-days") || 9);
        const nextStart = addScheduleDays(currentStart, dir);
    
        $week.attr("data-start", nextStart);
        renderScheduleStrip($section);
    
        const fetchStart = dir < 0 ? mondayOfSchedule(nextStart) : nextStart;
        fetchScheduleDaysIfNeeded($section, fetchStart, daysCount);
      }
    );

    $(document).on(
      "click",
      ".schedule-section #schedule-calendar-btn",
      function (e) {
        e.preventDefault();
        const $section = $(this).closest(".schedule-section");
        const fp = ensureSchedulePicker($section);
        if (fp) fp.toggle();
      }
    );

    $(document).on(
      "click",
      ".schedule-section .schedule-toggle-item",
      function (e) {
        e.preventDefault();
        const $section = $(this).closest(".schedule-section");
        const $extra = $(this)
          .closest(".flex-grow-1")
          .find(".schedule-lesson-extra");
        const willOpen = $extra.hasClass("d-none");

        $extra.toggleClass("d-none", !willOpen);
        $(this).text(willOpen ? "Свернуть" : "Развернуть");
        syncToggleAllLink($section);
      }
    );

    $(document).on(
      "click",
      ".schedule-section .schedule-toggle-all",
      function (e) {
        e.preventDefault();
        const $section = $(this).closest(".schedule-section");
        const $activeDay = $section.find(".schedule-day-content:not([hidden])");
        const $extras = $activeDay.find(".schedule-lesson-extra");
        if (!$extras.length) return;

        const willOpen = $extras.filter(".d-none").length > 0;
        $extras.toggleClass("d-none", !willOpen);
        $activeDay
          .find(".schedule-toggle-item")
          .text(willOpen ? "Свернуть" : "Развернуть");
        syncToggleAllLink($section);
      }
    );

    $(document).on(
      "click",
      ".schedule-section .schedule-select-all, .schedule-section .schedule-reset-selection",
      function (e) {
        e.preventDefault();
        const $section = $(this).closest(".schedule-section");
        const shouldCheck = $(this).hasClass("schedule-select-all");
        const $activeDay = $section.find(".schedule-day-content:not([hidden])");
        $activeDay.find(".schedule-lesson-check").prop("checked", shouldCheck);
        updateScheduleActionButtons($section);
      }
    );

    $(document).on(
      "change",
      ".schedule-section .schedule-lesson-check",
      function () {
        updateScheduleActionButtons($(this).closest(".schedule-section"));
      }
    );

    $(document).on(
      "change",
      '.schedule-section select[name="status"], .schedule-section select[name="direction"]',
      function () {
        syncLessonRowVisual($(this).closest(".schedule-lesson-row"));
      }
    );

    $(document).on(
      "change",
      '.schedule-section select[name="time"]',
      function () {
        sortDayLessonsByTime($(this).closest(".schedule-day-content"));
      }
    );

    $(document).on("click", ".schedule-section .schedule-copy", function (e) {
      e.preventDefault();
      const $section = $(this).closest(".schedule-section");
      const $activeDay = $section.find(".schedule-day-content:not([hidden])");
      const selectedItems = [];

      $activeDay.find(".schedule-lesson-check:checked").each(function () {
        selectedItems.push(
          extractLessonData($(this).closest(".schedule-lesson-row"))
        );
      });

      if (!selectedItems.length) return;
      scheduleState.copiedLessons = selectedItems.map((item) => ({
        ...item,
        id: 0,
      }));
      updateScheduleActionButtons($section);
    });

    $(document).on("click", ".schedule-section .schedule-paste", function (e) {
      e.preventDefault();
      const copied = scheduleState.copiedLessons;
      if (!copied.length) return;

      const $section = $(this).closest(".schedule-section");
      const $activeDay = $section.find(".schedule-day-content:not([hidden])");
      if (!$activeDay.length) return;

      copied.forEach((item) => {
        const $row = buildLessonRowFromData($section, { ...item, id: 0 });
        if ($row.length) $activeDay.append($row);
      });

      sortDayLessonsByTime($activeDay);
      syncEmptyDayState($activeDay);
      syncToggleAllLink($section);
      updateScheduleActionButtons($section);
    });

    $(document).on("click", ".schedule-section .schedule-delete", function (e) {
      e.preventDefault();
      const $section = $(this).closest(".schedule-section");
      const $activeDay = $section.find(".schedule-day-content:not([hidden])");
      const $checkedRows = $activeDay
        .find(".schedule-lesson-check:checked")
        .closest(".schedule-lesson-row");
      if (!$checkedRows.length) return;

      $checkedRows.remove();
      syncEmptyDayState($activeDay);
      syncToggleAllLink($section);
      updateScheduleActionButtons($section);
    });

    $(document).on(
      "click",
      ".schedule-section #schedule-add-lesson",
      function (e) {
        e.preventDefault();
        const $section = $(this).closest(".schedule-section");
        const $activeDay = $section.find(".schedule-day-content:not([hidden])");
        if (!$activeDay.length) return;

        const $row = buildLessonRowFromData($section, {
          id: 0,
          status: "",
          time: "",
          duration: "",
          direction: "",
          custom_title: "",
          teacher: "",
          hall: "",
          level: "",
          expanded: true,
        });

        if ($row.length) {
          $activeDay.append($row);
          syncEmptyDayState($activeDay);
          syncToggleAllLink($section);
          updateScheduleActionButtons($section);
        }
      }
    );

    // === Обработка отправки формы ===
    $(document).on("submit", "#invoice-form", function (e) {
      e.preventDefault();

      var $form = $(this);
      var $submitBtn = $form.find('button[type="submit"]');
      var originalBtnHtml = $submitBtn.html();

      // Теперь тип достаётся из скрытого поля (может не использоваться)
      var type = $form.find('input[name="invoice_type"]').val();

      var inn = $("#inn").val().trim();
      var customerType =
        inn.length === 12 ? "ip" : inn.length === 10 ? "company" : null;
      if (!customerType) {
        return alert("ИНН должен состоять из 10 или 12 символов");
      }

      // Добавляем поля юр.лица
      var formData =
        $(this).serialize() +
        "&customer_type=" +
        customerType +
        "&tax_code=" +
        encodeURIComponent(inn);

      // Отправляем на Toчку
      $.ajax({
        type: "POST",
        url: "../actions/payment/tochka_invoice.php",
        data: formData,
        dataType: "json",
        beforeSend: function () {
          $submitBtn
            .prop("disabled", true)
            .html(
              '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true" style="border-width:.15em; border-right-color:transparent;"></span>'
            );
        },
        statusCode: {
          200: function (res) {
            // Шлем письмо
            $.post("../actions/mail/send_mail_tochka.php", {
              email: $("[name=specialist_email]").val() || "",
              download_url: res.download_url || "",
              service_name: $("#service-name").val(),
            });
            alert("Счёт успешно отправлен");
            $("#invoiceModal").modal("hide");
          },
        },
        error: function (xhr) {
          alert(
            "Ошибка при отправке счёта: " +
              (xhr.responseJSON?.error || "Неизвестная ошибка")
          );
        },
        complete: function () {
          $submitBtn
            .prop("disabled", false)
            .html(originalBtnHtml || "Отправить счёт");
        },
      });
    });

    /*  $(document).on("submit", "#invoice-form", function (e) {
       e.preventDefault();
     
       // Шлём письмо
       $.post("../actions/mail/send_mail_tochka.php", {
         email: $("[name=specialist_email]").val() || "",
         service_name: $("#service-name").val()
       })
       .done(function () {
         alert("Письмо успешно отправлено");
         $("#invoiceModal").modal("hide");
       })
       .fail(function (xhr) {
         alert("Ошибка при отправке письма: " + (xhr.responseJSON?.error || "Неизвестная ошибка"));
       });
     }); */

    $(document).on("input change", ".promo-options input", function () {
      const $promoOptions = $(this).closest(".promo-options");
      // Теперь кнопка находится ВНУТРИ этого promo-options
      $promoOptions.find(".connect-service").prop("disabled", false);
    });

    let newEmployeeCounter = 0;
    $(document).on("click", "#add-employee-btn", function () {
      const newKey = "new_" + newEmployeeCounter++;
      const newEmployeeHtml = `
    <div class="employee-wrapper mb-3">
      <div class="row align-items-center" data-employee="${newKey}">
        <div class="col-md-7">
          <div class="row">
            <div class="col-md-4">
              <label class="form-label">Имя</label>
              <input type="text" name="employees[${newKey}][name]" class="form-control">
            </div>
            <div class="col-md-4">
              <label class="form-label">Фамилия</label>
              <input type="text" name="employees[${newKey}][lastname]" class="form-control">
            </div>
            <div class="col-md-4">
              <label class="form-label">Должность</label>
              <input type="text" name="employees[${newKey}][post]" class="form-control">
            </div>
          </div>
        </div>
        <div style="width:28%;flex:0 0 auto;" class="d-flex flex-column">
          <label class="form-label">Фотография</label>
          <input type="file" name="employees[${newKey}][photo]" class="form-control">
        </div>
        <div style="margin-top:30px;" class="col-1 d-flex align-items-end">
          <button type="button" class="btn btn-sm btn-danger remove-employee-btn me-2">Удалить</button>
        </div>
      </div>
      <hr>
    </div>
  `;
      $("#employees-container").append(newEmployeeHtml);
    });

    $(document).on("click", ".remove-employee-btn", function () {
      const wrapper = $(this).closest(".employee-wrapper");
      wrapper.remove();
    });

    let newServiceCounter = 0;

    $(document).on("click", "#add-service-btn", function () {
      const newKey = "new_" + newServiceCounter++;
      const newServiceHtml = `
    <div class="service-wrapper mb-3">
      <div class="row service-row align-items-end" data-service="${newKey}">
        <div class="col-md-5">
          <label class="form-label">Название услуги</label>
          <input type="text" name="services[${newKey}][name]" class="form-control">
        </div>

        <div class="col-md-4">
          <label class="form-label">Цена услуги</label>
          <input type="text" name="services[${newKey}][price]" class="form-control">
        </div>

        <div class="col-md-1">
          <div class="d-flex flex-column">
            <label class="form-label">От</label>
            <div class="form-check mt-auto">
              <input type="checkbox" name="services[${newKey}][is_active]" class="form-check-input">
            </div>
          </div>
        </div>

        <div class="col-md-2">
          <div class="d-flex flex-column">
            <label class="form-label">&nbsp;</label>
            <button type="button" class="btn btn-danger mt-auto delete-service-btn">Удалить</button>
          </div>
        </div>
      </div>
      <hr>
    </div>
  `;
      $("#services-container").append(newServiceHtml);
    });

    $(document).on("click", ".delete-service-btn", function () {
      $(this).closest(".service-wrapper").remove();
    });
  },
  bindEvents: function () {
    let self = this;

    $(self.selectors.pageSelector).on(
      "change",
      self.selectors.classificationSelect,
      function () {
        self.handleClassificationChange();

        const selectedVal = $(this).val();

        $("#input-classification-company_id").val(selectedVal);
      }
    );
  },
  updateReqButtons: function ($root) {
    const any = $root.find(".req-check:checked").length > 0;
    $root.find(".req-action, .req-invoice").prop("disabled", !any);
  },

  initReqPeriod: function ($root) {
    const input = $root.find("#req-period")[0];
    if (!input || input._flatpickr) return; // уже инициализирован

    flatpickr(input, {
      mode: "range",
      locale: "ru",
      dateFormat: "d.m.Y",
      onChange: (dates) => {
        // применяем только полный диапазон или полный сброс
        if (dates.length === 2 || dates.length === 0) {
          Specialists.applyReqFilters($root);
        }
        Specialists.updateReqControls($root);
      },
    });
  },

  // общий фильтр: период + статус
  applyReqFilters: function ($root) {
    const moderationByFilter = { published: "1", spam: "2" };
    const filter = $root.find("#spec-req-filter").val();

    const picker = $root.find("#req-period")[0]?._flatpickr;
    const dates = picker ? picker.selectedDates : [];
    const start = dates.length === 2 ? dates[0] : null;
    const end = dates.length === 2 ? dates[1] : null;

    $root.find(".req-item").each(function () {
      const d = new Date($(this).data("date") + "T00:00:00");
      const inPeriod = (!start || d >= start) && (!end || d <= end);
      const inStatus =
        filter === "all" || $(this).attr("data-status") === filter;
      const visible = inPeriod && inStatus;

      $(this).toggleClass("d-none", !visible);
      if (!visible) $(this).find(".req-check").prop("checked", false);
    });

    let anyVisible = false;
    $root.find(".req-month").each(function () {
      const has = $(this).find(".req-item:not(.d-none)").length > 0;
      $(this).toggleClass("d-none", !has);
      if (has) anyVisible = true;
    });

    // сообщение «Ничего не найдено» создаётся при необходимости
    let $empty = $root.find("#req-empty");
    if (!$empty.length) {
      $empty = $(
        '<p class="text-muted d-none" id="req-empty">Ничего не найдено</p>'
      );
      $root.append($empty);
    }
    $empty.toggleClass("d-none", anyVisible);

    Specialists.updateReqButtons($root);

    Specialists.updateReqControls($root);
  },
  handleClassificationChange: function () {
    let self = this;
    var selectedId = parseInt($(self.selectors.classificationSelect).val(), 10);
    var specialIds = [5, 6, 7, 8];

    if (specialIds.includes(selectedId)) {
      $(self.selectors.companyFieldsSelector).show();
      $(self.selectors.universityField).hide();
      $(self.selectors.companyContentSelector).show();
      $(self.selectors.companyTabSelector).show();

      // Сделать поле классификации бледным
      /* $(self.selectors.classificationSelect).addClass("select-faded"); */
    } else {
      $(self.selectors.companyFieldsSelector).hide();
      $(self.selectors.universityField).show();
      $(self.selectors.companyContentSelector).hide();
      $(self.selectors.companyTabSelector).hide();

      // Вернуть нормальный вид
      /* $(self.selectors.classificationSelect).removeClass("select-faded"); */
    }
  },
  initModalListeners: function () {
    const metaTitleInput = document.getElementById("input-meta-title");
    const metaDescriptionInput = document.getElementById(
      "input-meta-description"
    );
    const titleInput = document.getElementById("input-name");

    // Функция для обрезки текста до 150 символов
    function generateMetaDescription(text) {
      return text.length > 150 ? text.substring(0, 150) + "..." : text;
    }

    function decodeHTMLEntities(text) {
      let doc = new DOMParser().parseFromString(text, "text/html");
      return doc.documentElement.textContent;
    }

    if (titleInput) {
      titleInput.addEventListener("input", function () {
        metaTitleInput.value = titleInput.value;
      });
    }

    if (
      typeof tinymce !== "undefined" &&
      tinymce.get(
        Specialists.selectors.pageDescriptionSelector.replace("#", "")
      )
    ) {
      tinymce
        .get(Specialists.selectors.pageDescriptionSelector.replace("#", ""))
        .on("change", function () {
          const contentHtml = tinymce
            .get(Specialists.selectors.pageDescriptionSelector.replace("#", ""))
            .getContent();
          const textContent = contentHtml.replace(/<\/?[^>]+(>|$)/g, "").trim();
          const decodedText = decodeHTMLEntities(textContent);
          metaDescriptionInput.value = generateMetaDescription(decodedText);
        });
    }
  },
  initTinyMCE: function () {
    if (typeof tinymce !== "undefined") {
      tinymce.remove(Specialists.selectors.pageDescriptionSelector);

      tinymce.init({
        selector: Specialists.selectors.pageDescriptionSelector,
        plugins: "lists autolink", // удалили 'link'
        toolbar:
          "undo redo | formatselect | fontselect fontsizeselect | bold italic | alignleft aligncenter alignright | bullist numlist",
        branding: false,
        content_css:
          "https://fonts.googleapis.com/css2?family=Roboto:wght@300;400;700&display=swap",
        content_style: `
            body, p, h1, h2, h3, div, span {
                font-family: Roboto, sans-serif !important;
                font-size: 14px !important;
            }
        `,

        font_family_formats:
          "Roboto=Roboto, sans-serif;Arial=arial,helvetica,sans-serif;Courier New=courier new,courier;",
        font_size_formats:
          "8pt 9pt 10pt 11pt 12pt 13pt 14pt 15pt 16pt 17pt 18pt 19pt 20pt 24pt 36pt 48pt",
        block_formats: "Header 1=h1; Header 2=h2; Header 3=h3; Paragraph=p",
        style_formats: [
          { title: "Header 1", block: "h1" },
          { title: "Header 2", block: "h2" },
          { title: "Header 3", block: "h3" },
          { title: "Paragraph", block: "p" },
        ],
        force_br_newlines: true,
        force_p_newlines: false,
        forced_root_block: "div",

        // Отключаем настройки, связанные со ссылками
        relative_urls: false,
        remove_script_host: false,
        convert_urls: false,
        readonly: false,
        setup: function (editor) {
          let modalEl = document.querySelector(
            Specialists.selectors.modalEditSelector
          );
          let modalInstance = modalEl
            ? bootstrap.Modal.getInstance(modalEl)
            : null;

          function disableFocusTrap() {
            if (modalInstance && modalInstance._focustrap) {
              modalInstance._focustrap.deactivate();
            }
          }

          function enableFocusTrap() {
            if (modalInstance && modalInstance._focustrap) {
              modalInstance._focustrap.activate();
            }
          }

          editor.on("OpenWindow", function () {
            disableFocusTrap();
            setTimeout(() => {
              const input = document.querySelector(".tox-dialog input");
              if (input) input.focus();
            }, 50);
          });

          editor.on("CloseWindow", function () {
            enableFocusTrap();
          });

          editor.on("init", function () {
            console.log("Editor initialized");
          });
        },
      });
    } else {
      console.error("TinyMCE не загружен.");
    }
  },
  previewFile: function (previewElement, file, fileInput) {
    if (file) {
      const reader = new FileReader();
      reader.onload = function (e) {
        previewElement.attr("src", e.target.result); // Обновление превью
        fileInput.attr("data-file", file.name); // Обновление атрибута data-file
      };
      reader.readAsDataURL(file);
    }
  },
  modalAdd: function () {
    let button = $(this),
      id = button.attr("data-id") ?? 0,
      buttonContent = button.html();

    $.ajax({
      type: "POST",
      url: "actions/specialist/get_modal.php",
      dataType: "json",
      data: { id: id },
      beforeSend: function () {
        Helper.loadingButton(button);
        $(Specialists.selectors.modalAddSelector).remove();
      },
      success: function (json) {
        $(Specialists.selectors.pageSelector).append(json.code);
        $(Specialists.selectors.modalAddSelector).modal("show");
        Helper.loadingButton(button, buttonContent);
        Specialists.initTinyMCE();
        Specialists.initModalListeners();
        Specialists.handleClassificationChange();
      },
    });
  },
  add: function () {
    let button = $(this),
      id = button.attr("data-id") ?? 0,
      buttonContent = button.html(),
      formData = new FormData();

    if (id !== 0) {
      formData.append("id", id);
    } else {
      // Если id равно 0, не передаем его вообще
      formData.append("id", ""); // Или можно использовать null
    }

    formData.append("name", $("#input-name").val());
    formData.append("lastname", $("#input-lastname").val());
    formData.append("slug", $("#input-slug").val());

    // --- ГАЛЕРЕЯ ---
    $("#content-gallery .admin-gallery-grid .admin-gallery-item").each(
      function (index) {
        let $slot = $(this);
        let fileInput = $slot.find('input[type="file"]')[0];
        let file = fileInput?.files?.[0];
        let existingFilename = $slot.find(".existing-photo-input").val();

        if ($slot.hasClass("avatar-slot")) {
          // --- АВАТАР ---
          if (file) {
            formData.append("photo", file);
          } else if (existingFilename) {
            formData.append("existing_photos[0]", existingFilename);
          }
          if (photoRemoved) {
            formData.append("remove_photo", "1");
          }
        } else {
          let galleryIndex = index - 1; // 0 - 10

          if (file) {
            formData.append(`gallery_files[${galleryIndex}]`, file);
          } else if (existingFilename) {
            formData.append(`existing_photos[${index}]`, existingFilename);
          } else {
            formData.append(`existing_photos[${index}]`, "");
          }
        }
      }
    );

    // --- ЗАЛЫ ---
    $("#admin-rooms-list .admin-room-block").each(function () {
      let $room = $(this);
      let roomKey = $room.attr("data-room-index");
      let roomName = $room.find(".admin-room-name-input").val();

      formData.append(`rooms[${roomKey}][name]`, roomName);

      $room
        .find(".admin-gallery-grid .admin-gallery-item")
        .each(function (photoIndex) {
          let $slot = $(this);
          let fileInput = $slot.find('input[type="file"]')[0];
          let file = fileInput?.files?.[0];
          let existingFilename = $slot.find(".existing-photo-input").val();

          if (file) {
            formData.append(`rooms[${roomKey}][photos][${photoIndex}]`, file);
          } else if (existingFilename) {
            formData.append(
              `rooms[${roomKey}][existing_photos][${photoIndex}]`,
              existingFilename
            );
          } else {
            formData.append(
              `rooms[${roomKey}][existing_photos][${photoIndex}]`,
              ""
            );
          }
        });
    });
    formData.append("city_id", $("#input-city_id").val());
    formData.append("email", $("#input-email").val());
    formData.append("phone", $("#input-phone").val());
    formData.append("password", $("#input-password").val());
    formData.append("inn", $("#input-inn").val());
    formData.append("type", $("#input-type").val());
    formData.append("classification_id", $("#input-classification_id").val());

    // Добавляем данные компании
    const classificationId = parseInt($("#input-classification_id").val(), 10);
    const specialIds = [5, 6, 7, 8];

    if (specialIds.includes(classificationId)) {
      formData.append("company_id", $("#input-company_id").val());
      formData.append("company_name", $("#input-company").val());
      formData.append("company_classification_id", classificationId);
    } else {
      formData.append("remove_company", 1);

      let universityValues = [];
      $('input[name="university[]"]').each(function () {
        const val = $(this).val().trim();
        if (val) universityValues.push(val);
      });

      formData.append("university", JSON.stringify(universityValues));
    }

    $("#employees-container .employee-wrapper").each(function (index) {
      let employeeBlock = $(this);

      // Читаем реальный ID из скрытого инпута, либо формируем временный ключ для нового
      let employeeId = employeeBlock.find(`input[name$="[id]"]`).val();
      let key = employeeId && employeeId > 0 ? employeeId : `new_${index}`;

      let employeeName = employeeBlock.find(`input[name$="[name]"]`).val();
      let employeeLastname = employeeBlock
        .find(`input[name$="[lastname]"]`)
        .val();
      let employeePost = employeeBlock.find(`input[name$="[post]"]`).val();

      let employeeFileInput = employeeBlock.find(`input[type="file"]`)[0];
      let employeePhotoFile = employeeFileInput?.files[0];

      let employeePhotoHidden = employeeBlock
        .find(`input[name$="[photo_existing]"]`)
        .val();

      if (employeeName && employeePost) {
        // Если это существующий сотрудник, передаем его реальный ID в ключе, чтобы бэкенд сделал UPDATE
        formData.append(`employees[${key}][id]`, employeeId || 0);
        formData.append(`employees[${key}][name]`, employeeName);
        formData.append(`employees[${key}][lastname]`, employeeLastname);
        formData.append(`employees[${key}][post]`, employeePost);

        if (employeePhotoFile) {
          formData.append(`employees[${key}][photo]`, employeePhotoFile);
        } else if (employeePhotoHidden) {
          formData.append(
            `employees[${key}][photo_existing]`,
            employeePhotoHidden
          );
        }
      }
    });

    if ($("#input-active:checked").length)
      formData.append("active", $("#input-active:checked").val());

    formData.append("contacts_email", $("#input-contacts-email").val());
    formData.append("contacts_site", $("#input-contacts-site").val());
    formData.append("contacts_tg", $("#input-contacts-tg").val());
    formData.append("contacts_vk", $("#input-contacts-vk").val());
    formData.append("contacts_dzen", $("#input-contacts-dzen").val());
    formData.append("contacts_max", $("#input-contacts-max").val());

    // Блок контакты
    formData.append("address", $("#contact-address").val());
    formData.append("metro", $("#contact-metro").val());
    formData.append("street", $("#contact-street").val());
    formData.append("house", $("#contact-house").val());
    formData.append("how_to_get", $("#contact-how-to-get").val());

    let scheduleParts = {};

    // Заполняем начальную структуру
    for (let i = 1; i <= 7; i++) {
      scheduleParts[i] = {
        start: false,
        end: false,
        b_start: false,
        b_end: false,
        // vac не добавляем по умолчанию
      };
    }

    $("[name^='schedule']").each(function () {
      let name = $(this).attr("name");
      let dayMatch = name.match(/\[(\d+)\]/);
      let fieldMatch = name.match(/\[([a-z_]+)\]/);

      if (!dayMatch || !fieldMatch) return;

      let day = dayMatch[1];
      let fieldName = fieldMatch[1];
      let value = $(this).val();

      if (fieldName === "vac") {
        // Если чекбокс НЕ отмечен → это рабочий день → добавляем vac: false
        if (!$(this).is(":checked")) {
          scheduleParts[day]["vac"] = false;
        }
        // Если чекбокс отмечен — ничего не добавляем (по умолчанию будет выходной)
      } else {
        scheduleParts[day][fieldName] = value ? value : false;
      }
    });

    // Теперь scheduleParts не содержит vac у выходных
    let scheduleString = JSON.stringify(scheduleParts);
    formData.append("schedule", scheduleString);

    let documents = {};

    // Обрабатываем старые документы
    $("[data-document]").each(function () {
      let docKey = $(this).data("document");
      let nameInput = $(`[name="documents[${docKey}][name]"]`);
      let fileInput = $(`[name="documents[${docKey}][file]"]`)[0];
      let file = fileInput.files[0];
      let existingFile = $(
        `[name="documents[${docKey}][file_existing]"]`
      ).val();

      formData.append(`documents[${docKey}][name]`, nameInput.val());

      if (file) {
        formData.append(`documents[${docKey}][file]`, file);
      } else if (existingFile) {
        formData.append(`documents[${docKey}][file_existing]`, existingFile);
      }
    });

    // Новый документ
    $("[name^='documents[new_]']").each(function () {
      const nameInput = $(this)
        .closest("[data-document]")
        .find("input[name^='documents[new_][name]']");
      const fileInput = $(this)
        .closest("[data-document]")
        .find("input[name^='documents[new_][file]']")[0];

      const name = nameInput.val();
      const file = fileInput?.files?.[0] || null;
      const key = $(this).closest("[data-document]").data("document");

      if (name || file) {
        documents[key] = {
          name: name || false,
          file: file ? file.name : false,
        };

        formData.append(`documents[${key}][name]`, name);
        if (file) formData.append(`documents[${key}][file]`, file);
      }
    });

    formData.append("foundation", $("#input-foundation").val());
    formData.append(
      "page-discription",
      tinymce
        .get(Specialists.selectors.pageDescriptionSelector.replace("#", ""))
        .getContent()
    );

    let servicesArray = [];

    $("#content-services .row[data-service]").each(function () {
      let name = $(this).find('input[name*="[name]"]').val(),
        price = $(this).find('input[name*="[price]"]').val(),
        isActive = $(this).find('input[name*="[is_active]"]').is(":checked")
          ? 1
          : 0;

      if (name && price) {
        servicesArray.push({
          name: name,
          price: price,
          is_active: isActive,
        });
      }
    });

    formData.append("services", JSON.stringify(servicesArray));

    // Сбор данных о новой услуге, если добавлена
    let newName = $(`#service-new-name`).val(),
      newPrice = $(`#service-new-price`).val(),
      newIsActive = $(`#service-new-active`).is(":checked") ? 1 : 0;

    if (newName && newPrice) {
      formData.append(`services[new][name]`, newName);
      formData.append(`services[new][price]`, newPrice);
      formData.append(`services[new][is_active]`, newIsActive);
    }

    // Добавление выбранных специализаций
    $(".form-check-input[name^='specializations']:checked").each(function () {
      let specializationId = $(this).attr("name").match(/\d+/)[0];
      formData.append(`specializations[${specializationId}]`, 1);
    });

    formData.append("meta_title", $("#input-meta-title").val());
    formData.append("meta_description", $("#input-meta-description").val());
    formData.append("meta_keywords", $("#input-meta-keywords").val());

    $(".js-equipment-checkbox:checked").each(function () {
      formData.append(`equipment[${$(this).val()}]`, $(this).val());
    });

    const requestChanges = {};
    $(".requests-section .req-item").each(function () {
      if (this.dataset.status === this.dataset.initialStatus) return;
      const id = $(this).find(".req-check").val();
      if (id) requestChanges[id] = this.dataset.status;
    });
    if (Object.keys(requestChanges).length) {
      formData.append("request_statuses", JSON.stringify(requestChanges));
    }

    const $scheduleSection = $(".schedule-section");
    if ($scheduleSection.length) {
      const schedulePayload = {};
    
      $scheduleSection.find(".schedule-day-content").each(function () {
        const $day = $(this);
        const ymd = String($day.attr("data-date") || "");
        if (!ymd) return;
    
        const items = [];
        $day.children(".schedule-lesson-row").each(function () {
          const $row = $(this);
          const time = String($row.find('select[name="time"]').val() || "");
          const duration = String($row.find('select[name="duration"]').val() || "");
          const direction = String($row.find('select[name="direction"]').val() || "");
          const customTitle = String($row.find('input[name="custom_title"]').val() || "");
    
          if (!time && !duration && !direction && !customTitle) return;
    
          items.push({
            id: Number($row.attr("data-lesson-id") || 0),
            status: String($row.find('select[name="status"]').val() || "open"),
            time,
            duration,
            direction,
            custom_title: customTitle,
            teacher: String($row.find('select[name="teacher"]').val() || ""),
            hall: String($row.find('select[name="hall"]').val() || ""),
            level: String($row.find('select[name="level"]').val() || ""),
          });
        });
    
        schedulePayload[ymd] = items;
      });
    
      formData.append("schedule_data", JSON.stringify(schedulePayload));
    }

    $.ajax({
      type: "POST",
      url: "actions/specialist/add_specialist.php",
      dataType: "json",
      contentType: false,
      processData: false,
      data: formData,
      beforeSend: function () {
        Helper.loadingButton(button);
        Helper.removeValidation(Specialists.selectors.modalAddSelector);
      },
      success: function (json) {
        Helper.loadingButton(button, buttonContent);
        if (json.error) {
          $.each(json.error, function (key, value) {
            $(`#input-${key}`)
              .addClass("is-invalid")
              .after(Helper.invalidFeedback(value));
          });
          if (json.error) {
            let errorMessages = Object.values(json.error).join("<br>"); // Объединяем ошибки в один текст с переносами строк

            // Проверяем, есть ли уже alert, если да – удаляем
            $(".alert-error").remove();

            // Добавляем новый alert перед формой
            $(Specialists.selectors.modalAddSelector).prepend(`
                    <div class="alert alert-danger alert-error" role="alert">
                        ${errorMessages}
                    </div>
                `);
          }

          let errorMessages = Object.values(json.error).join("<br>");

          $(".alert-error").remove();

          $(Specialists.selectors.modalAddSelector).prepend(`
                <div class="alert alert-danger alert-error" role="alert">
                    ${errorMessages}
                </div>
            `);
        }

        if (json.fatal) {
          Helper.fatalError(json.fatal);
        }

        if (json.success) {
          location.reload();
        }
      },
    });
  },
  manageRequest: function () {
    let button = $(this);
    let recordId = button.data("id"); // ID записи подключения (должен совпадать с id контейнера)
    let type = button.data("type"); // "banner" или "journal"
    let action = button.data("action"); // "publish" или "delete"

    let confirmText =
      action === "publish"
        ? "Разместить запрос с обновлёнными данными?"
        : "Отклонить запрос?";
    if (!confirm(confirmText)) {
      return;
    }

    // Формируем базовую нагрузку (payload)
    let payload = { id: recordId, type: type, action: action };

    // Если публикуем, считываем дополнительные поля из контейнера
    if (action === "publish") {
      // Изменили выбор контейнера — теперь ищем ближайшую карточку, где находится кнопка
      let container = button.closest(".card");
      payload.ad_line1 = container.find(".ad_line1").val() || "";
      payload.ad_line2 = container.find(".ad_line2").val() || "";
      payload.ad_line3 = container.find(".ad_line3").val() || "";
      payload.start_date = container.find(".start_date").val() || "";
      payload.end_date = container.find(".end_date").val() || "";
    }

    $.ajax({
      type: "POST",
      url: "actions/specialist/manage_request.php",
      data: payload,
      beforeSend: function () {
        Helper.loadingButton(button);
      },
      success: function (response) {
        try {
          let res = JSON.parse(response);
          if (res.success) {
            // При успешном обновлении скрываем контейнер запроса
            $("#" + type + "-request-details-" + recordId).fadeOut();
            location.reload();
          } else {
            alert(res.error || "Ошибка выполнения запроса");
          }
        } catch (e) {
          console.error("Неверный формат ответа:", response);
        }
      },
      error: function (error) {
        console.error("Ошибка запроса:", error);
      },
    });
  },
  connectService: function () {
    var $btn = $(this);
    var idx = $btn.data("idx");
    var orderId = $btn.data("order-id");
    var $wrapper = $btn.closest(".promo-options-wrapper");
    var $optionsRow = $wrapper.find('.promo-options[data-idx="' + idx + '"]');
    var $currentRow = $wrapper.prev(".row");

    // Данные
    var serviceType = $btn.data("service-type"); // "page", "child" или "parent"
    var id = $btn.data("id");
    var blockId = $btn.data("block-id");
    var specialist_id = $btn.data("specialist-id");
    var service_slug = $btn.data("service-slug");
    var classificationId = $btn.data("classifications-id");

    var priceBlock1 = parseFloat($btn.data("price-block-1")) || 0;
    var priceBlock2 = parseFloat($btn.data("price-block-2")) || 0;

    // Заголовок
    var serviceTitle = $currentRow.find(".col-3").text().trim();
    var serviceName =
      serviceType === "child"
        ? 'Подраздел "' + serviceTitle + '"'
        : serviceType === "parent"
        ? 'Раздел "' + serviceTitle + '"'
        : serviceTitle;

    // Считываем sort из radio внутри своего ряда
    var sort = 0;
    var val = $optionsRow
      .find('input[name="promoPlacement_' + idx + '"]:checked')
      .val();
    if (val == "block_top_specialists") sort = 1;
    else if (val == "block_specialist_positions") sort = 2;

    // Даты
    var dateStart = $optionsRow.find(".date-start").val();
    var dateExpires = $optionsRow.find(".date-expires").val();

    var weeks = 1;
    if (dateStart && dateExpires) {
      var startDate = new Date(dateStart);
      var endDate = new Date(dateExpires);
      var timeDiff = endDate - startDate + 24 * 60 * 60 * 1000; // включаем последний день
      weeks = Math.ceil(timeDiff / (7 * 24 * 60 * 60 * 1000));
    }

    // Рассчитываем сумму за все недели
    var baseAmount = sort == 1 ? priceBlock1 : priceBlock2;
    var amount = (baseAmount * weeks).toFixed(2);

    // blockId по классификации
    /* var blockId = "";
    if ([1, 2, 5, 6, 7].includes(classificationId)) blockId = 1;
    if ([3, 8].includes(classificationId)) blockId = 2;
    if (classificationId === 4) blockId = 3; */

    // Собираем payload
    var payload = {
      specialist_id: specialist_id,
      sort: sort,
      order_id: orderId,
      date_start: dateStart,
      date_expires: dateExpires,
      service_name: serviceName,
      amount: amount,
      service_slug: service_slug,
    };
    if (blockId) payload.block_id = blockId;
    if (id) payload.id = id;

    // AJAX-запрос
    $.ajax({
      type: "POST",
      url: "actions/specialist/connect_service.php",
      data: payload,
      beforeSend: function () {
        $btn.prop("disabled", true).text("Подключение...");
      },
      success: function (response) {
        try {
          var res = JSON.parse(response);
          if (res.success) {
            // Обновляем кнопку Отключить внутри своего ряда
            $optionsRow.find(".disconnect").each(function () {
              var $disc = $(this);
              if (!$disc.data("id")) {
                $disc.data("id", res.id).prop("disabled", false);
              }
            });

            // Меняем бейдж на "Подключено"
            var $badge = $currentRow.find(".btn-sm.text-white");
            $badge
              .removeClass("btn-secondary")
              .addClass("btn-info")
              .text("Подключено");

            // Обновляем data-connected и data-connections на кнопке "Проверить"
            var $check = $currentRow.find(".check-service");
            $check.data("connected", 1);
            if (res.updatedConnections) {
              $check.attr(
                "data-connections",
                JSON.stringify(res.updatedConnections)
              );
            }

            // Перезагрузка для синхронизации
            location.reload();
          } else {
            alert(res.error || "Ошибка выполнения запроса");
          }
        } catch (e) {
          console.error("Неверный формат ответа:", response);
        }
      },
      error: function (err) {
        console.error("Ошибка AJAX:", err);
      },
      complete: function () {
        $btn.prop("disabled", false).text("Подключить");
      },
    });
  },
  promoAdd: function () {
    let button = $(this);
    let promoId = button.data("id");
    let specialistId = button.data("specialist-id");
    let type = button.data("type");

    let durationCheckbox = $(`input[name="duration_${promoId}"]:checked`);
    let selectedDuration = durationCheckbox.val();

    let durationCheckboxOption = $(`input[name="duration_${promoId}"]:checked`);
    let selectedDurationOption = durationCheckboxOption.val();
    var price = parseFloat(button.data("price")) || 0;
    let priceOld = parseFloat(button.data("price-old")) || price;
    var orderId = Date.now();

    if (type == "option") {
      if (!selectedDurationOption) {
        alert("Пожалуйста, выберите срок подключения");
        return;
      }
      if (!confirm("Подключить опцию?")) {
        return;
      }
      let discount = parseFloat(button.data("discount")) || 0;
      let finalPrice = discount
        ? (price * (1 - discount / 100)).toFixed(2)
        : price.toFixed(2);

      let payload = {
        specialist_id: specialistId,
        option_id: promoId,
        order_id: orderId,
        amount: finalPrice,
      };

      $.ajax({
        type: "POST",
        url: "actions/specialist/connect_option.php",
        data: payload,
        beforeSend: function () {
          // Показываем индикатор загрузки на кнопке
          button
            .prop("disabled", true)
            .html(
              '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Подключение...'
            );
        },
        success: function (response) {
          try {
            let res = JSON.parse(response);
            if (res.success) {
              // Успешное подключение
              alert("Опция успешно подключена!");
              location.reload(); // Перезагружаем страницу для обновления данных
            } else {
              // Ошибка
              alert(res.error || "Ошибка при подключении опции");
            }
          } catch (e) {
            console.error("Неверный формат ответа:", response);
            alert("Ошибка при обработке ответа сервера");
          }
        },
        error: function (error) {
          console.error("Ошибка запроса:", error);
          alert("Ошибка при отправке запроса");
        },
        complete: function () {
          // Восстанавливаем кнопку
          button.prop("disabled", false).html("Подключить");
        },
      });
    }

    if (type == "tariff") {
      if (!selectedDuration) {
        alert("Пожалуйста, выберите срок подключения (1 или 3 месяца).");
        return;
      }

      if (!confirm("Подключить тариф?")) {
        return;
      }

      let duration = parseInt(selectedDuration, 10);
      let finalAmount = duration === 1 ? priceOld : price * duration;

      let payload = {
        specialist_id: specialistId,
        tariff_id: promoId,
        duration: parseInt(selectedDuration, 10),
        order_id: orderId,
        amount: finalAmount.toFixed(2),
      };

      $.ajax({
        type: "POST",
        url: "actions/specialist/connect_tariff.php",
        data: payload,
        beforeSend: function () {
          // Показываем индикатор загрузки на кнопке
          button
            .prop("disabled", true)
            .html(
              '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Подключение...'
            );
        },
        success: function (response) {
          try {
            let res = JSON.parse(response);
            if (res.success) {
              // Успешное подключение
              alert("Тариф успешно подключен!");
              location.reload(); // Перезагружаем страницу для обновления данных
            } else {
              // Ошибка
              alert(res.error || "Ошибка при подключении тарифа");
            }
          } catch (e) {
            console.error("Неверный формат ответа:", response);
            alert("Ошибка при обработке ответа сервера");
          }
        },
        error: function (error) {
          console.error("Ошибка запроса:", error);
          alert("Ошибка при отправке запроса");
        },
        complete: function () {
          // Восстанавливаем кнопку
          button.prop("disabled", false).html("Подключить");
        },
      });
    }
  },
  promoDelete: function () {
    let button = $(this);
    let promoId = button.attr("data-id");
    let specialistId = button.data("specialist-id");
    let type = button.data("type");

    const typeNames = {
      tariff: "тариф",
      option: "опцию",
      promo: "промо-размещение",
    };

    if (
      !typeNames[type] ||
      !confirm(`Вы уверены, что хотите удалить ${typeNames[type]}?`)
    ) {
      return;
    }

    let payload = {
      specialist_id: specialistId,
      id: promoId,
      type: type,
    };

    $.ajax({
      type: "POST",
      url: "actions/specialist/disconnect.php",
      data: payload,
      beforeSend: function () {
        button
          .prop("disabled", true)
          .html(
            '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Удаление...'
          );
      },
      success: function (response) {
        try {
          let res = JSON.parse(response);
          if (res.success) {
            alert(`Подключение успешно удалено!`);
            location.reload();
          } else {
            alert(res.error || "Ошибка при удалении");
          }
        } catch (e) {
          console.error("Ошибка парсинга ответа:", response);
          alert("Ошибка при обработке ответа сервера");
        }
      },
      error: function (error) {
        console.error("Ошибка запроса:", error);
        alert("Ошибка при отправке запроса");
      },
      complete: function () {
        button.prop("disabled", false).html("Отключить");
      },
    });
  },
  delete: function () {
    let id = $(this).attr("data-id"),
      button = $(this);

    if (confirm("Вы уверены, что хотите удалить специалиста?")) {
      $.ajax({
        type: "POST",
        url: "actions/specialist/delete_specialists.php",
        dataType: "json",
        data: { id: id },
        beforeSend: function () {
          Helper.loadingButton(button);
        },
        success: function (json) {
          if (json.success) location.reload();
        },
      });
    }
  },
  file: function () {
    $(Specialists.selectors.photoSelector).click();
  },
  classification: function () {
    let type = +$(this)
      .children(`option[value=${$(this).val()}]`)
      .attr("data-type");
    $(this).siblings("#input-type").val(type);

    if (type === 1) $("#input-company").css("display", "none");
    if (type === 2) $("#input-company").css("display", "block");
  },
  deleteReview: function (reviewId, reviewElement) {
    if (!confirm("Вы уверены, что хотите удалить этот отзыв?")) {
      return;
    }

    $.ajax({
      type: "POST",
      url: "actions/specialist/delete_review.php",
      data: { id: reviewId },
      dataType: "json",
      success: function (response) {
        if (response.success) {
          reviewElement.remove();
        } else {
          alert("Ошибка при удалении отзыва: " + response.error);
        }
      },
      error: function () {
        alert("Ошибка при отправке запроса на сервер.");
      },
    });
  },
  requestsApplyStatus: function () {
    const $root = $(this).closest(".requests-section");
    const status = $(this).attr("data-status");
    const st = reqStatusMap[status];
    if (!st) return;

    $root.find(".req-check:checked").each(function () {
      const $item = $(this).closest(".req-item");
      $item.attr("data-status", status);
      $item
        .find(".req-status")
        .removeClass(reqStatusClasses)
        .addClass(st.cls)
        .text(st.text);
      // рамка у несохранённых изменений (необязательно, можно удалить строку)
      $item
        .find(".card")
        .toggleClass(
          "border-primary",
          status !== $item.attr("data-initial-status")
        );
      $(this).prop("checked", false);
    });

    Specialists.applyReqFilters($root); // перефильтрует и пересчитает доступность кнопок
  },
  requestsInvoiceOpen: function () {
    const $root = $(this).closest(".requests-section");
    const $checked = $root.find(".req-check:checked");
    if (!$checked.length) return;

    // период = от самой ранней до самой поздней из выбранных заявок
    const dates = $checked
      .map(function () {
        return $(this).closest(".req-item").attr("data-date");
      })
      .get()
      .sort();
    const fmt = (s) => s.split("-").reverse().join(".");
    const period =
      dates[0] === dates[dates.length - 1]
        ? fmt(dates[0])
        : fmt(dates[0]) + " - " + fmt(dates[dates.length - 1]);

    const price = parseFloat($root.attr("data-request-price")) || 0;

    const $form = $("#requests-invoice-form");
    $form[0].reset();
    $form.find("input[type=hidden]").remove();
    $("#ri-alert").addClass("d-none");
    $("#ri-inn").removeClass("is-invalid");

    $("#ri-period").val(period);
    $("#ri-count").val($checked.length);
    $("#ri-amount").val((price * $checked.length).toFixed(2) + " руб.");
    $("#ri-inn").val($root.attr("data-inn") || ""); // пусто, если ИНН нет в базе

    const hidden = (name, value) =>
      $("<input>", { type: "hidden", name: name, value: value }).appendTo(
        $form
      );
    hidden("specialist_id", $root.attr("data-specialist-id"));
    hidden("specialist_email", $root.attr("data-login-email") || "");
    $checked.each(function () {
      hidden("ids[]", this.value);
    });

    bootstrap.Modal.getOrCreateInstance(
      document.getElementById("requestsInvoiceModal")
    ).show();
  },

  requestsInvoiceSubmit: function (e) {
    e.preventDefault();
    const $form = $(this);
    const $btn = $form.find('button[type="submit"]');
    const btnHtml = $btn.html();
    const $alert = $("#ri-alert");
    const inn = $("#ri-inn").val().trim();

    if (!/^\d{10}$|^\d{12}$/.test(inn)) {
      $("#ri-inn").addClass("is-invalid");
      return;
    }
    $("#ri-inn").removeClass("is-invalid");
    $alert.addClass("d-none");

    $.ajax({
      type: "POST",
      url: "../actions/payment/tochka_invoice_requests.php",
      dataType: "json",
      data: $form.serialize(),
      beforeSend: function () {
        $btn
          .prop("disabled", true)
          .html(
            '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>'
          );
      },
      success: function (res) {
        if (!res.success) {
          $alert
            .text(res.error || "Ошибка при отправке счёта")
            .removeClass("d-none");
          return;
        }

        // письмо специалисту
        $.post("../actions/mail/send_mail_requests_invoice.php", {
          email: $form.find("[name=specialist_email]").val() || "",
          specialist_id: $form.find("[name=specialist_id]").val(),
          download_url: res.download_url,
          requests_count: res.count,
        }).fail(function () {
          alert("Счёт выставлен, но письмо специалисту отправить не удалось");
        });

        // обновляем строки: и текущий, и «исходный» статус, чтобы общая кнопка сохранения не пересылала их повторно
        const $root = $("#content-requests .requests-section");
        const st = reqStatusMap.invoice_sent;
        res.updated.forEach(function (id) {
          const $item = $root
            .find('.req-check[value="' + id + '"]')
            .closest(".req-item");
          $item.attr({
            "data-status": "invoice_sent",
            "data-initial-status": "invoice_sent",
          });
          $item
            .find(".req-status")
            .removeClass(reqStatusClasses)
            .addClass(st.cls)
            .text(st.text);
          $item.find(".card").removeClass("border-primary");
          $item.find(".req-check").prop("checked", false);
        });
        Specialists.applyReqFilters($root);

        bootstrap.Modal.getOrCreateInstance(
          document.getElementById("requestsInvoiceModal")
        ).hide();
      },
      error: function (xhr) {
        $alert
          .text(xhr.responseJSON?.error || "Неизвестная ошибка")
          .removeClass("d-none");
      },
      complete: function () {
        $btn.prop("disabled", false).html(btnHtml);
      },
    });
  },

  updateReqControls: function ($root) {
    $root.find(".req-controls").addClass("d-none");

    $root
      .find(".req-month")
      .filter(function () {
        return $(this).find(".req-item:not(.d-none)").length > 0;
      })
      .first()
      .find(".req-controls")
      .removeClass("d-none");
  },
};

export { Specialists };
