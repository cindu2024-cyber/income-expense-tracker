
"use strict";

// Select HTML elements
const form = document.getElementById("transactionForm");
const descriptionInput = document.getElementById("description");
const amountInput = document.getElementById("amount");
const typeInput = document.getElementById("type");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("date");

const transactionList = document.getElementById("transactionList");
const emptyMessage = document.getElementById("emptyMessage");
const errorMessage = document.getElementById("errorMessage");
const filterType = document.getElementById("filterType");

// Store transactions
let transactions = [];

const STORAGE_KEY = "paisaPilotTransactions";

// Indian currency format
const currency = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR"
});

// Set today's date
const today = new Date();
const localDate = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0")
].join("-");

dateInput.value = localDate;
dateInput.max = localDate;

// Load saved transactions
function loadTransactions() {
    try {
        const savedData = JSON.parse(
            localStorage.getItem(STORAGE_KEY) || "[]"
        );

        transactions = Array.isArray(savedData)
            ? savedData.filter(item =>
                item &&
                typeof item.id === "string" &&
                typeof item.description === "string" &&
                Number.isFinite(Number(item.amount)) &&
                Number(item.amount) > 0 &&
                ["income", "expense"].includes(item.type) &&
                typeof item.category === "string" &&
                typeof item.date === "string"
            )
            : [];

    } catch (error) {
        transactions = [];
        console.error("Unable to load saved transactions", error);
    }
}

// Save transactions
function saveTransactions() {
    try {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(transactions)
        );
    } catch (error) {
        errorMessage.textContent =
            "Unable to save data in your browser.";
        console.error(error);
    }
}

// Add transaction
form.addEventListener("submit", function(event) {

    event.preventDefault();

    const description = descriptionInput.value.trim();
    const amount = Number(amountInput.value);
    const type = typeInput.value;
    const category = categoryInput.value;
    const date = dateInput.value;

    // Validation
    if (!description) {
        errorMessage.textContent =
            "Please enter a description.";
        return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
        errorMessage.textContent =
            "Please enter a valid positive amount.";
        return;
    }

    if (!category) {
        errorMessage.textContent =
            "Please select a category.";
        return;
    }

    if (!date || date > localDate) {
        errorMessage.textContent =
            "Please select a valid date.";
        return;
    }

    errorMessage.textContent = "";

    // Create new transaction
    const transaction = {
        id: crypto.randomUUID(),
        description,
        amount,
        type,
        category,
        date
    };

    transactions.push(transaction);

    saveTransactions();

    form.reset();
    dateInput.value = localDate;

    filterType.value = "all";

    updateApp();

    descriptionInput.focus();
});

// Calculate totals
function calculateSummary() {

    const summary = transactions.reduce(
        (result, transaction) => {

            if (transaction.type === "income") {
                result.income += transaction.amount;
            } else {
                result.expense += transaction.amount;
            }

            return result;

        },
        {
            income: 0,
            expense: 0
        }
    );

    const balance = summary.income - summary.expense;

    document.getElementById("totalIncome").textContent =
        currency.format(summary.income);

    document.getElementById("totalExpense").textContent =
        currency.format(summary.expense);

    document.getElementById("balance").textContent =
        currency.format(balance);
}

// Display transactions
function displayTransactions() {

    const selectedType = filterType.value;

    const filteredTransactions = [...transactions]
        .filter(transaction =>
            selectedType === "all" ||
            transaction.type === selectedType
        )
        .sort((a, b) =>
            b.date.localeCompare(a.date)
        );

    transactionList.replaceChildren();

    emptyMessage.hidden = filteredTransactions.length > 0;

    if (transactions.length > 0 &&
        filteredTransactions.length === 0) {

        emptyMessage.querySelector("h3").textContent =
            "No Matching Transactions";

        emptyMessage.querySelector("p").textContent =
            "Try selecting another filter.";

    } else {

        emptyMessage.querySelector("h3").textContent =
            "No Transactions Yet!";

        emptyMessage.querySelector("p").textContent =
            "Add your first transaction to get started.";
    }

    filteredTransactions.forEach(transaction => {

        const item = document.createElement("li");
        item.className = "transaction-item";

        const info = document.createElement("div");
        info.className = "transaction-info";

        const title = document.createElement("h3");
        title.textContent = transaction.description;

        const details = document.createElement("p");
        details.textContent =
            `${transaction.category} | ${transaction.date}`;

        info.append(title, details);

        const amount = document.createElement("span");

        amount.className =
            `transaction-amount ${transaction.type}`;

        const sign =
            transaction.type === "income" ? "+" : "-";

        amount.textContent =
            `${sign}${currency.format(transaction.amount)}`;

        const deleteButton = document.createElement("button");

        deleteButton.textContent = "Delete";
        deleteButton.className = "delete-btn";
        deleteButton.type = "button";

        deleteButton.setAttribute(
            "aria-label",
            `Delete ${transaction.description}`
        );

        deleteButton.addEventListener("click", () => {
            deleteTransaction(transaction.id);
        });

        item.append(info, amount, deleteButton);

        transactionList.appendChild(item);

    });
}

// Delete transaction
function deleteTransaction(id) {

    transactions = transactions.filter(
        transaction => transaction.id !== id
    );

    saveTransactions();

    updateApp();
}

// Update complete application
function updateApp() {

    calculateSummary();

    displayTransactions();

}

// Filter transactions
filterType.addEventListener("change", displayTransactions);

// Initial application load
loadTransactions();

updateApp();
