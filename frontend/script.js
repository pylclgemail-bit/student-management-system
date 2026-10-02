/*
    Student Management System - page behaviour.

    What this file does:

        on page load  ->  fetch the saved students and draw them in a table
        on add        ->  save a new student, then draw it in the table
        on edit       ->  save the new name for one student
        on delete     ->  remove one student

    Requests use relative URLs ("/students" rather than "http://..."), so the
    browser sends them to whichever address served this page. Everything stays
    on one address, which means nothing extra has to be set up for the browser
    to be allowed to make the request.

    THE LIST IS HELD IN `students`
    -------------------------------
    `students` is the array of everything currently on screen. It is the source
    of truth, which means any row can be put back exactly as it was by calling
    renderStudents(). That is how Cancel, and a failed delete, put the table
    right again without any special-case code.
*/

// Find the elements on the page once, at the top, so we can reuse them below
// instead of searching for them again and again.
const form = document.getElementById("student-form");
const idInput = document.getElementById("student-id");
const nameInput = document.getElementById("student-name");
const message = document.getElementById("message");

const table = document.querySelector(".student-table");
const rows = document.getElementById("student-rows");
const countBadge = document.getElementById("student-count");

const emptyState = document.getElementById("empty-state");
const emptyTitle = document.getElementById("empty-title");
const emptyHint = document.getElementById("empty-hint");

// Friendly names for the two fields, used to make error messages readable.
const FIELD_LABELS = { id: "Student ID", name: "Student Name" };

// Everything currently on screen. Filled in by loadStudents() on page load, and
// kept up to date afterwards by adding, editing and deleting.
let students = [];

// ---------------------------------------------------------------------------
// SMALL HELPERS
// ---------------------------------------------------------------------------
// Finds one student in the list by ID.
function findStudent(id) {
    for (let i = 0; i < students.length; i++) {
        if (students[i].id === Number(id)) {
            return students[i];
        }
    }
    return null;
}

// Finds the table row showing one student.
function rowFor(id) {
    for (let i = 0; i < rows.children.length; i++) {
        if (Number(rows.children[i].dataset.id) === Number(id)) {
            return rows.children[i];
        }
    }
    return null;
}

// True while some row is mid-edit or waiting to be confirmed. Only one row is
// allowed to be in that state at a time, so the page is never ambiguous.
function somethingIsPending() {
    return rows.querySelector(".is-editing, .is-confirming") !== null;
}

// Creates a button that runs a function when clicked.
// type="button" matters: it stops the button ever submitting the Add Student
// form that lives further up the page.
function makeButton(label, className, onClick, ariaLabel) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.className = className;

    if (ariaLabel) {
        button.setAttribute("aria-label", ariaLabel);
    }

    button.addEventListener("click", onClick);
    return button;
}

// ---------------------------------------------------------------------------
// MESSAGES
// ---------------------------------------------------------------------------
// Writes a message into the box above the list. The "type" decides its colour:
// "success" is green with a tick, "error" is red with a warning sign. The
// stylesheet does the colouring, so this function stays tiny.
function showMessage(text, type) {
    message.className = "message " + type;
    message.textContent = text;
}

// Turns whatever the server said went wrong into one readable sentence.
// A simple problem arrives as text ("Student 99 already exists"); a problem
// with the values arrives as a list, which we summarise instead of dumping
// technical wording on the page.
function readableError(data) {
    if (data && typeof data.detail === "string") {
        return data.detail;
    }

    if (data && Array.isArray(data.detail) && data.detail.length > 0) {
        const first = data.detail[0];
        const field = (first.loc || [])[first.loc.length - 1];
        const label = FIELD_LABELS[field];

        if (label) {
            return label + " is not valid. Please check it and try again.";
        }
        return "Please check the details you entered and try again.";
    }

    return "Something went wrong. Please try again.";
}

// ---------------------------------------------------------------------------
// DRAWING THE TABLE
// ---------------------------------------------------------------------------
// Puts the ordinary Edit and Delete buttons in a row's Actions cell.
function renderActions(row, student) {
    const cell = row.querySelector(".col-actions");
    cell.innerHTML = "";

    const box = document.createElement("div");
    box.className = "action-buttons";

    box.appendChild(makeButton(
        "Edit",
        "btn btn-edit",
        function () { startEditing(student.id); },
        "Edit " + student.name
    ));

    box.appendChild(makeButton(
        "Delete",
        "btn btn-danger",
        function () { askToDelete(student.id); },
        "Delete " + student.name
    ));

    cell.appendChild(box);
}

// Builds one row for one student, with a cell for each column.
// data-label is only used on small screens, where the column headings are
// hidden and each cell prints its own label instead.
function buildRow(student) {
    const row = document.createElement("tr");
    row.dataset.id = student.id;

    const idCell = document.createElement("td");
    idCell.className = "col-id";
    idCell.setAttribute("data-label", "Student ID");
    idCell.textContent = student.id;

    const nameCell = document.createElement("td");
    nameCell.className = "col-name";
    nameCell.setAttribute("data-label", "Student Name");
    nameCell.textContent = student.name;

    const actionCell = document.createElement("td");
    actionCell.className = "col-actions";
    actionCell.setAttribute("data-label", "Actions");

    row.appendChild(idCell);
    row.appendChild(nameCell);
    row.appendChild(actionCell);

    renderActions(row, student);

    return row;
}

// Shows a friendly sentence instead of an empty table.
function showEmpty(title, hint) {
    table.hidden = true;
    emptyTitle.textContent = title;
    emptyHint.textContent = hint;
    emptyState.hidden = false;
    countBadge.textContent = "0";
}

// Draws the whole list from `students`. Calling this is also how any half-
// finished row is reset back to normal, which is why Cancel is so short.
function renderStudents() {
    rows.innerHTML = "";   // clear first, so a redraw never doubles rows

    if (students.length === 0) {
        showEmpty("No students added yet.", "Use the form above to add your first student.");
        return;
    }

    for (let i = 0; i < students.length; i++) {
        rows.appendChild(buildRow(students[i]));
    }

    countBadge.textContent = students.length;
    table.hidden = false;
    emptyState.hidden = true;
}

// ---------------------------------------------------------------------------
// EDIT A STUDENT
// ---------------------------------------------------------------------------
// Replaces a row's name with a text box, and Edit/Delete with Save/Cancel.
// The ID stays as plain text on the left: it identifies the student and is
// never changed.
function startEditing(id) {
    if (somethingIsPending()) {
        renderStudents();   // tidy away any other row that was left open
    }

    const row = rowFor(id);
    const student = findStudent(id);
    if (row === null || student === null) {
        return;
    }

    row.classList.add("is-editing");

    // Swap the name for a text box holding the current name.
    const input = document.createElement("input");
    input.type = "text";
    input.className = "edit-input";
    input.value = student.name;
    input.setAttribute("aria-label", "New name for " + student.name);

    // Enter saves, Escape gives up - both feel natural in a text box.
    input.addEventListener("keydown", function (event) {
        if (event.key === "Enter") {
            event.preventDefault();
            saveEdit(id, input);
        } else if (event.key === "Escape") {
            event.preventDefault();
            renderStudents();
        }
    });

    const nameCell = row.querySelector(".col-name");
    nameCell.textContent = "";
    nameCell.appendChild(input);

    // Swap the buttons for Save and Cancel.
    const cell = row.querySelector(".col-actions");
    cell.innerHTML = "";

    const box = document.createElement("div");
    box.className = "action-buttons";
    box.appendChild(makeButton(
        "Save",
        "btn btn-save",
        function () { saveEdit(id, input); },
        "Save changes"
    ));
    box.appendChild(makeButton(
        "Cancel",
        "btn btn-cancel",
        renderStudents,
        "Cancel editing"
    ));
    cell.appendChild(box);

    input.focus();
    input.select();   // the old name is selected, so typing replaces it
}

// Sends the new name. The body carries both values because the update endpoint
// expects the whole student, even though only the name can change.
function saveEdit(id, input) {
    const name = input.value.trim();

    // An empty name is not worth sending.
    if (name === "") {
        showMessage("Please enter a name before saving.", "error");
        input.focus();
        return;
    }

    const row = rowFor(id);
    if (row !== null) {
        row.classList.add("is-busy");
    }

    fetch("/students/" + id, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: Number(id), name: name })
    })
        .then(function (response) {
            return response.json().then(function (data) {
                return { ok: response.ok, data: data };
            });
        })
        .then(function (result) {
            if (result.ok) {
                const saved = result.data;

                // Remember the new name, then draw the row normally again.
                const student = findStudent(id);
                if (student !== null) {
                    student.name = saved.name;
                }
                renderStudents();

                showMessage(saved.name + " was updated.", "success");
            } else {
                // Leave the row exactly as it is, with the typed name still in
                // the box, so nothing the user wrote is lost.
                if (row !== null) {
                    row.classList.remove("is-busy");
                }
                showMessage(readableError(result.data), "error");
            }
        })
        .catch(function () {
            if (row !== null) {
                row.classList.remove("is-busy");
            }
            showMessage(
                "We couldn't save your changes. Please check your connection and try again.",
                "error"
            );
        });
}

// ---------------------------------------------------------------------------
// DELETE A STUDENT
// ---------------------------------------------------------------------------
// Turns the Actions cell into a question with two answers, instead of deleting
// straight away. Nothing is sent until "Yes, delete" is clicked.
function askToDelete(id) {
    if (somethingIsPending()) {
        renderStudents();
    }

    const row = rowFor(id);
    const student = findStudent(id);
    if (row === null || student === null) {
        return;
    }

    row.classList.add("is-confirming");

    const cell = row.querySelector(".col-actions");
    cell.innerHTML = "";

    const box = document.createElement("div");
    box.className = "action-buttons";

    const question = document.createElement("span");
    question.className = "confirm-text";
    question.textContent = "Delete " + student.name + "?";
    box.appendChild(question);

    box.appendChild(makeButton(
        "Yes, delete",
        "btn btn-danger-solid",
        function () { deleteStudent(id); },
        "Confirm delete"
    ));

    // "Keep" simply redraws the table, which puts the row back untouched.
    box.appendChild(makeButton(
        "Keep",
        "btn btn-cancel",
        renderStudents,
        "Keep this student"
    ));

    cell.appendChild(box);
}

function deleteStudent(id) {
    const student = findStudent(id);
    const name = student === null ? String(id) : student.name;

    fetch("/students/" + id, { method: "DELETE" })
        .then(function (response) {
            return response.json().then(function (data) {
                return { ok: response.ok, data: data };
            });
        })
        .then(function (result) {
            // Take the student out of the list and redraw. renderStudents()
            // also fixes the count badge, and shows the empty state if that was
            // the last one.
            if (result.ok) {
                removeStudent(id);
                renderStudents();
                showMessage(name + " was deleted.", "success");
            } else {
                // Redrawing restores the row, so the student stays visible.
                renderStudents();
                showMessage(readableError(result.data), "error");
            }
        })
        .catch(function () {
            renderStudents();
            showMessage(
                "We couldn't delete that student. Please check your connection and try again.",
                "error"
            );
        });
}

// Takes one student out of the list.
function removeStudent(id) {
    const kept = [];
    for (let i = 0; i < students.length; i++) {
        if (students[i].id !== Number(id)) {
            kept.push(students[i]);
        }
    }
    students = kept;
}

// ---------------------------------------------------------------------------
// LOAD THE STUDENTS THAT ARE ALREADY SAVED
// ---------------------------------------------------------------------------
// This runs once, as soon as the page has loaded.
function loadStudents() {
    fetch("/students")
        .then(function (response) {
            if (!response.ok) {
                throw new Error("load failed");
            }
            return response.json();
        })
        .then(function (list) {
            students = list;
            renderStudents();
        })
        .catch(function () {
            // Show a plain sentence rather than a raw error, and say what to do
            // next so the user is not left guessing.
            showEmpty(
                "We couldn't load your students right now.",
                "Please refresh the page to try again."
            );
            showMessage("Something went wrong while loading your students.", "error");
        });
}

// ---------------------------------------------------------------------------
// ADD A NEW STUDENT
// ---------------------------------------------------------------------------
// "submit" fires when the user clicks "Add Student" or presses Enter in a field.
form.addEventListener("submit", function (event) {
    // Without this, the browser would reload the page and throw away the list.
    event.preventDefault();

    // .value is what the user typed. .trim() removes spaces from the start and
    // end, so a box containing only spaces counts as empty.
    const id = idInput.value.trim();
    const name = nameInput.value.trim();

    // Step 1: check that both fields were filled in, before calling the server.
    if (id === "" || name === "") {
        showMessage("Please fill in both Student ID and Student Name.", "error");
        return; // stop here - nothing is sent
    }

    // Step 2: send the student to be saved.
    // The body has to contain exactly two things: the ID as a number and the
    // name as text. The ID box is type="number", so Number() turns the text
    // into a real number.
    fetch("/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: Number(id), name: name })
    })
        .then(function (response) {
            // Reading the body works for success and error replies alike, so
            // both can be handled in the same step.
            return response.json().then(function (data) {
                return { ok: response.ok, data: data };
            });
        })
        .then(function (result) {
            if (result.ok) {
                // Step 3a: it was saved, so show the student that came back.
                students.push(result.data);
                renderStudents();
                showMessage(
                    result.data.name + " was added to your student list.",
                    "success"
                );

                // Step 4: empty the form, ready for the next student.
                idInput.value = "";
                nameInput.value = "";
                idInput.focus();
            } else {
                // Step 3b: it was refused. Show the reason in plain words and
                // leave what the user typed in place so they can fix it.
                showMessage(readableError(result.data), "error");
            }
        })
        .catch(function () {
            // fetch() only fails like this when the server could not be reached
            // at all, so the wording is about the connection, not the values.
            showMessage(
                "We couldn't save that student. Please check your connection and try again.",
                "error"
            );
        });
});

loadStudents();