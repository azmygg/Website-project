(function () {
    "use strict";

    var STORAGE_BOOKINGS = "weboBookings";
    var REF_PATTERN = /^[A-Z]{2}\d{3}[A-Z]$/;
    var NAME_PATTERN = /^[A-Za-z\u0600-\u06FF][A-Za-z\u0600-\u06FF\s'\-]*$/;
    var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun",
                  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    var CLASS_KEYS = { "Economy": "economy", "Business": "business", "First Class": "first" };

    var form = document.getElementById("booking-form");
    var refInput = document.getElementById("reference");
    var nameInput = document.getElementById("lastname");
    var resultsSection = document.getElementById("booking-results");
    var message = document.getElementById("results-message");
    var card = document.getElementById("booking-card");
    var details = document.getElementById("booking-details");
    var actions = document.getElementById("booking-actions");
    var btnChange = document.getElementById("btn-change");
    var btnCancel = document.getElementById("btn-cancel");
    var eticket = document.getElementById("eticket");
    var eticketDetails = document.getElementById("eticket-details");

    if (!form || !resultsSection) {
        return;
    }

    var currentReference = null;

    // ---------- Storage ----------

    function readBookings() {
        try {
            var raw = window.localStorage.getItem(STORAGE_BOOKINGS);
            var list = raw ? JSON.parse(raw) : [];
            return Array.isArray(list) ? list : [];
        } catch (e) {
            return [];
        }
    }

    function saveBookings(list) {
        try {
            window.localStorage.setItem(STORAGE_BOOKINGS, JSON.stringify(list));
            return true;
        } catch (e) {
            return false;
        }
    }

    // ---------- Input helpers ----------

    function normalizeRef(value) {
        return value.trim().toUpperCase().replace(/\s+/g, "");
    }

    function normalizeName(value) {
        return value.trim().replace(/\s+/g, " ").toLowerCase();
    }

    function isValidName(value) {
        return value.length >= 2 && NAME_PATTERN.test(value);
    }

    function pad(n) {
        return n < 10 ? "0" + n : String(n);
    }

    // Converts "14 Mar 2027" (how the booking stores dates) to "2027-03-14".
    function displayDateToIso(text) {
        var m = /^(\d{1,2}) ([A-Za-z]{3}) (\d{4})$/.exec(String(text || "").trim());
        if (!m) return "";
        var month = MONTHS.indexOf(m[2]);
        if (month < 0) return "";
        return m[3] + "-" + pad(month + 1) + "-" + pad(Number(m[1]));
    }

    // ---------- Display helpers ----------

    function showMessage(text, isSuccess) {
        message.textContent = text;
        message.classList.toggle("success", !!isSuccess);
    }

    function fillList(dl, pairs) {
        dl.textContent = "";
        pairs.forEach(function (pair) {
            if (pair[1] === null || pair[1] === undefined || pair[1] === "") return;
            var dt = document.createElement("dt");
            dt.textContent = pair[0];
            var dd = document.createElement("dd");
            dd.textContent = String(pair[1]);
            dl.appendChild(dt);
            dl.appendChild(dd);
        });
    }

    function hideResults() {
        resultsSection.hidden = true;
        card.hidden = true;
        actions.hidden = true;
        eticket.hidden = true;
        currentReference = null;
    }

    function formatMoney(amount, currency) {
        return currency + " " + Number(amount).toLocaleString("en-US");
    }

    // ---------- Rendering a booking ----------

    function renderBooking(b) {
        var isRoundTrip = b.trip === "Round trip";
        var isConfirmed = b.status === "Confirmed";

        resultsSection.hidden = false;
        currentReference = b.reference;

        if (b.status === "Changed") {
            card.hidden = true;
            actions.hidden = true;
            eticket.hidden = true;
            showMessage("This booking was changed. Your new booking reference is " +
                        (b.replacedBy || "in your confirmation") +
                        ". Search that reference to see your new flight.", false);
            return;
        }

        card.hidden = false;

        if (isConfirmed) {
            showMessage("Booking found.", true);
        } else {
            showMessage("This booking is " + String(b.status).toLowerCase() + ".", false);
        }

        fillList(details, [
            ["Booking reference", b.reference],
            ["Passenger", b.lastName],
            ["Status", b.status],
            ["Flight", b.airline + " " + b.flightNumber],
            ["From", b.from.city + " (" + b.from.code + ")"],
            ["To", b.to.city + " (" + b.to.code + ")"],
            ["Trip", b.trip],
            ["Departure", b.departureDate + " \u00B7 " + b.departureTime],
            ["Arrival", b.arrivalTime],
            ["Return", isRoundTrip ? b.returnDate : null],
            ["Duration", b.duration],
            ["Stops", b.stops],
            ["Passengers", b.passengers],
            ["Class", b.travelClass],
            ["Total paid", formatMoney(b.total, b.currency)]
        ]);

        actions.hidden = !isConfirmed;
        eticket.hidden = !isConfirmed;

        if (isConfirmed) {
            fillList(eticketDetails, [
                ["Reference", b.reference],
                ["Passenger", b.lastName],
                ["Flight", b.airline + " " + b.flightNumber],
                ["Route", b.from.code + " \u2192 " + b.to.code],
                ["Date", b.departureDate],
                ["Departure", b.departureTime],
                ["Class", b.travelClass]
            ]);
        }

        if (resultsSection.scrollIntoView) {
            resultsSection.scrollIntoView({ behavior: "smooth", block: "start" });
        }
    }

    // ---------- Change flight ----------

    function classKey(label) {
        return CLASS_KEYS[label] || "economy";
    }

    // Opens the flight search pre-filled with this booking's route and dates.
    // The "replaces" parameter tells flight-results.js which booking to update.
    function buildChangeUrl(b) {
        var isRoundTrip = b.trip === "Round trip";
        var p = new URLSearchParams();
        p.set("from", b.from.city + " (" + b.from.code + ")");
        p.set("to", b.to.city + " (" + b.to.code + ")");
        p.set("trip", isRoundTrip ? "round" : "oneway");
        p.set("departure", displayDateToIso(b.departureDate));
        if (isRoundTrip) {
            p.set("return", displayDateToIso(b.returnDate));
        }
        p.set("passengers", String(b.passengers));
        p.set("class", classKey(b.travelClass));
        return "flight-results.html?" + p.toString();
    }

    // ---------- Cancel booking ----------

    function cancelBooking() {
        if (!currentReference) return;

        var list = readBookings();
        var target = list.find(function (b) {
            return b.reference === currentReference;
        });

        if (!target || target.status !== "Confirmed") {
            showMessage("This booking can no longer be cancelled.", false);
            return;
        }

        var sure = window.confirm(
            "Cancel booking " + target.reference + "? This cannot be undone."
        );
        if (!sure) return;

        target.status = "Cancelled";
        target.cancelledAt = new Date().toISOString();

        if (!saveBookings(list)) {
            showMessage("Could not save the cancellation in this browser.", false);
            return;
        }

        renderBooking(target);
        showMessage("Your booking " + target.reference + " has been cancelled.", true);
    }

    // ---------- Events ----------

    form.addEventListener("submit", function (event) {
        event.preventDefault();

        var ref = normalizeRef(refInput.value);
        var name = nameInput.value.trim().replace(/\s+/g, " ");

        if (!REF_PATTERN.test(ref)) {
            hideResults();
            showMessage("Booking references look like AB123C (2 letters, 3 digits, 1 letter).", false);
            refInput.focus();
            return;
        }

        if (!isValidName(name)) {
            hideResults();
            showMessage("The last name can only contain letters, spaces, - and '.", false);
            nameInput.focus();
            return;
        }

        var match = readBookings().find(function (b) {
            return String(b.reference).toUpperCase() === ref &&
                   normalizeName(String(b.lastName)) === normalizeName(name);
        });

        if (!match) {
            hideResults();
            showMessage("No booking matches that reference and last name. Please check and try again.", false);
            return;
        }

        renderBooking(match);
    });

    btnChange.addEventListener("click", function () {
        var list = readBookings();
        var target = list.find(function (b) {
            return b.reference === currentReference;
        });

        if (!target || target.status !== "Confirmed") {
            showMessage("This booking can no longer be changed.", false);
            return;
        }

        // Remember which booking is being changed. This survives Edit search
        // because it lives in sessionStorage, not in the URL.
        window.sessionStorage.setItem("weboChange", JSON.stringify({
            reference: target.reference,
            lastName: target.lastName
        }));

        window.location.href = buildChangeUrl(target);
    });

    btnCancel.addEventListener("click", cancelBooking);
})();