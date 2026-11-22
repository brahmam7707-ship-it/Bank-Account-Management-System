/* =====================================================
   BANK ACCOUNT MANAGEMENT SYSTEM
   Frontend Academic Project
   HTML + CSS + JavaScript + LocalStorage
===================================================== */

"use strict";

// =====================================================
// 1. APPLICATION CONFIGURATION
// =====================================================

const STORAGE = {
    USERS: "bams_users",
    CURRENT_USER: "bams_current_user"
};

const STARTING_BALANCE = 5000;

let currentUser = null;
let toastTimer = null;


// =====================================================
// 2. BASIC STORAGE FUNCTIONS
// =====================================================

function getUsers() {
    try {
        return JSON.parse(localStorage.getItem(STORAGE.USERS)) || [];
    } catch {
        return [];
    }
}

function saveUsers(users) {
    localStorage.setItem(STORAGE.USERS, JSON.stringify(users));
}

function saveCurrentUser() {
    if (!currentUser) return;

    const users = getUsers();
    const index = users.findIndex(user => user.id === currentUser.id);

    if (index !== -1) {
        users[index] = currentUser;
        saveUsers(users);
    }

    localStorage.setItem(STORAGE.CURRENT_USER, currentUser.id);
}

function loadCurrentUser() {
    const userId = localStorage.getItem(STORAGE.CURRENT_USER);

    if (!userId) return null;

    return getUsers().find(user => user.id === userId) || null;
}


// =====================================================
// 3. HELPER FUNCTIONS
// =====================================================

function generateAccountNumber() {
    return "BAMS" + Math.floor(1000000000 + Math.random() * 9000000000);
}

function generateIFSC() {
    return "DEMO0001234";
}

function generateReference() {
    return "BAMS" + Date.now() + Math.floor(Math.random() * 1000);
}

function formatMoney(amount) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2
    }).format(amount);
}

function getAmount(id) {
    const input = document.getElementById(id);
    const amount = Number(input.value);

    if (!Number.isFinite(amount) || amount <= 0) {
        return null;
    }

    return Math.round(amount * 100) / 100;
}

function showMessage(elementId, message, type = "success") {
    const element = document.getElementById(elementId);

    if (!element) return;

    element.textContent = message;
    element.className = "message " + type;
}

function showToast(message) {
    const toast = document.getElementById("toast");

    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 3000);
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

function createUserId() {
    return "USER" + Date.now() + Math.floor(Math.random() * 1000);
}

function getTotals(user) {
    const transactions = user.transactions || [];

    const deposits = transactions
        .filter(item => item.type === "Deposit")
        .reduce((sum, item) => sum + item.amount, 0);

    const withdrawals = transactions
        .filter(item => item.type === "Withdrawal")
        .reduce((sum, item) => sum + item.amount, 0);

    const transfers = transactions
        .filter(item => item.type === "Transfer")
        .reduce((sum, item) => sum + item.amount, 0);

    return {
        deposits,
        withdrawals,
        transfers
    };
}


// =====================================================
// 4. LOGIN AND REGISTRATION TAB SWITCHING
// =====================================================

const loginTab = document.getElementById("loginTab");
const registerTab = document.getElementById("registerTab");

const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");

function showLoginForm() {
    loginForm.classList.remove("hidden");
    registerForm.classList.add("hidden");

    loginTab.classList.add("active");
    registerTab.classList.remove("active");

    document.getElementById("authMessage").textContent = "";
}

function showRegisterForm() {
    registerForm.classList.remove("hidden");
    loginForm.classList.add("hidden");

    registerTab.classList.add("active");
    loginTab.classList.remove("active");

    document.getElementById("authMessage").textContent = "";
}

loginTab.addEventListener("click", showLoginForm);
registerTab.addEventListener("click", showRegisterForm);

document.getElementById("showRegister").addEventListener("click", event => {
    event.preventDefault();
    showRegisterForm();
});

document.getElementById("showLogin").addEventListener("click", event => {
    event.preventDefault();
    showLoginForm();
});


// =====================================================
// 5. CUSTOMER REGISTRATION
// =====================================================

registerForm.addEventListener("submit", event => {
    event.preventDefault();

    const name = document.getElementById("registerName").value.trim();
    const email = document.getElementById("registerEmail").value.trim().toLowerCase();
    const phone = document.getElementById("registerPhone").value.trim();
    const password = document.getElementById("registerPassword").value;
    const accountType = document.getElementById("registerAccountType").value;

    if (!name || !email || !phone || !password) {
        showMessage("authMessage", "Please complete all fields.", "error");
        return;
    }

    if (!/^\d{10}$/.test(phone)) {
        showMessage("authMessage", "Enter a valid 10-digit demo mobile number.", "error");
        return;
    }

    if (password.length < 6) {
        showMessage("authMessage", "Password must contain at least 6 characters.", "error");
        return;
    }

    const users = getUsers();

    if (users.some(user => user.email === email)) {
        showMessage("authMessage", "This email is already registered.", "error");
        return;
    }

    const newUser = {
        id: createUserId(),
        name,
        email,
        phone,
        password,
        accountNumber: generateAccountNumber(),
        ifsc: generateIFSC(),
        accountType,
        balance: STARTING_BALANCE,
        transactions: [],
        kyc: {
            status: "Not Submitted",
            name: "",
            documentType: "",
            documentReference: ""
        },
        createdAt: new Date().toISOString()
    };

    users.push(newUser);
    saveUsers(users);

    registerForm.reset();

    showLoginForm();

    document.getElementById("loginEmail").value = email;

    showMessage(
        "authMessage",
        "Registration successful! Your demo account is ready. Please log in."
    );
});


// =====================================================
// 6. CUSTOMER LOGIN
// =====================================================

loginForm.addEventListener("submit", event => {
    event.preventDefault();

    const email = document.getElementById("loginEmail").value.trim().toLowerCase();
    const password = document.getElementById("loginPassword").value;

    const users = getUsers();

    const user = users.find(
        item => item.email === email && item.password === password
    );

    if (!user) {
        showMessage(
            "authMessage",
            "Invalid email or password. Please try again.",
            "error"
        );
        return;
    }

    currentUser = user;

    localStorage.setItem(STORAGE.CURRENT_USER, user.id);

    loginForm.reset();

    openApplication();

    showToast("Welcome back, " + currentUser.name + "!");
});


// =====================================================
// 7. OPEN APPLICATION
// =====================================================

function openApplication() {
    if (!currentUser) return;

    document.getElementById("authSection").classList.add("hidden");
    document.getElementById("appSection").classList.remove("hidden");

    updateUserInformation();
    updateDashboard();
    updateAccounts();
    updateProfile();
    updateKYC();
    updateAdmin();
    updateReports();

    showPage("dashboard");
}


// =====================================================
// 8. UPDATE CUSTOMER INFORMATION
// =====================================================

function updateUserInformation() {
    const safeName = escapeHTML(currentUser.name);

    document.getElementById("sidebarUserName").textContent = safeName;
    document.getElementById("topbarUserName").textContent = safeName;
    document.getElementById("welcomeName").textContent = safeName;

    document.getElementById("dashboardAccountNumber").textContent =
        currentUser.accountNumber;

    document.getElementById("dashboardAccountType").textContent =
        currentUser.accountType;

    document.getElementById("dashboardIFSC").textContent =
        currentUser.ifsc;

    document.getElementById("dashboardKycStatus").textContent =
        currentUser.kyc.status;
}


// =====================================================
// 9. PAGE NAVIGATION
// =====================================================

const pageTitles = {
    dashboard: "Dashboard",
    accounts: "My Accounts",
    deposit: "Deposit Money",
    withdraw: "Withdraw Money",
    transfer: "Fund Transfer",
    transactions: "Transactions",
    kyc: "KYC Management",
    profile: "My Profile",
    admin: "Admin Dashboard",
    reports: "Banking Reports"
};

function showPage(pageName) {
    if (!currentUser) return;

    if (["admin", "reports"].includes(pageName)) {
        showToast("Admin and reports pages are demo views for this customer.");
    }

    document.querySelectorAll(".page").forEach(page => {
        page.classList.remove("active");
    });

    const selectedPage = document.getElementById(pageName + "Page");

    if (!selectedPage) return;

    selectedPage.classList.add("active");

    document.querySelectorAll(".nav-link").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.page === pageName
        );
    });

    document.getElementById("pageTitle").textContent =
        pageTitles[pageName] || "Dashboard";

    document.getElementById("sidebar").classList.remove("open");

    if (pageName === "transactions") {
        renderTransactions();
    }

    if (pageName === "admin") {
        updateAdmin();
    }

    if (pageName === "reports") {
        updateReports();
    }
}

document.querySelectorAll("[data-page]").forEach(button => {
    button.addEventListener("click", () => {
        showPage(button.dataset.page);
    });
});


// =====================================================
// 10. SIDEBAR MOBILE MENU
// =====================================================

document.getElementById("menuToggle").addEventListener("click", () => {
    document.getElementById("sidebar").classList.toggle("open");
});


// =====================================================
// 11. DASHBOARD
// =====================================================

function updateDashboard() {
    if (!currentUser) return;

    const totals = getTotals(currentUser);

    document.getElementById("dashboardBalance").textContent =
        formatMoney(currentUser.balance);

    document.getElementById("dashboardDeposits").textContent =
        formatMoney(totals.deposits);

    document.getElementById("dashboardWithdrawals").textContent =
        formatMoney(totals.withdrawals + totals.transfers);

    document.getElementById("dashboardTransactions").textContent =
        currentUser.transactions.length;

    renderRecentTransactions();
}

function renderRecentTransactions() {
    const tbody = document.getElementById("dashboardRecentTransactions");

    const recent = currentUser.transactions.slice(0, 5);

    tbody.innerHTML = "";

    if (recent.length === 0) {
        tbody.innerHTML =
            '<tr><td colspan="5">No transactions available.</td></tr>';
        return;
    }

    recent.forEach(transaction => {
        const row = document.createElement("tr");

        row.innerHTML = `
            <td>${escapeHTML(transaction.date)}</td>
            <td>${escapeHTML(transaction.description)}</td>
            <td>${escapeHTML(transaction.reference)}</td>
            <td class="type-${transaction.type.toLowerCase()}">
                ${escapeHTML(transaction.type)}
            </td>
            <td>${formatMoney(transaction.amount)}</td>
        `;

        tbody.appendChild(row);
    });
}


// =====================================================
// 12. ACCOUNT MANAGEMENT
// =====================================================

function updateAccounts() {
    if (!currentUser) return;

    document.getElementById("accountHolderName").textContent =
        currentUser.name;

    document.getElementById("accountPageNumber").textContent =
        currentUser.accountNumber;

    document.getElementById("accountPageType").textContent =
        currentUser.accountType;

    document.getElementById("accountPageIFSC").textContent =
        currentUser.ifsc;

    document.getElementById("accountPageBalance").textContent =
        formatMoney(currentUser.balance);
}


// =====================================================
// 13. ADD TRANSACTION
// =====================================================

function addTransaction(type, amount, description, method = "-") {
    const transaction = {
        date: new Date().toLocaleString("en-IN"),
        type,
        amount,
        description,
        method,
        reference: generateReference()
    };

    currentUser.transactions.unshift(transaction);

    saveCurrentUser();

    updateDashboard();
    updateAccounts();
    updateAdmin();
    updateReports();
}


// =====================================================
// 14. DEPOSIT MONEY
// =====================================================

document.getElementById("depositForm").addEventListener("submit", event => {
    event.preventDefault();

    const amount = getAmount("depositAmount");
    const description =
        document.getElementById("depositDescription").value.trim();

    if (amount === null) {
        showMessage("depositMessage", "Enter a valid amount.", "error");
        return;
    }

    if (amount > 10000000) {
        showMessage("depositMessage", "Demo deposit limit exceeded.", "error");
        return;
    }

    currentUser.balance = Math.round((currentUser.balance + amount) * 100) / 100;

    addTransaction(
        "Deposit",
        amount,
        description || "Cash deposit"
    );

    event.target.reset();

    showMessage(
        "depositMessage",
        formatMoney(amount) + " deposited successfully!"
    );

    showToast("Deposit successful.");
});


// =====================================================
// 15. WITHDRAW MONEY
// =====================================================

document.getElementById("withdrawForm").addEventListener("submit", event => {
    event.preventDefault();

    const amount = getAmount("withdrawAmount");

    const description =
        document.getElementById("withdrawDescription").value.trim();

    if (amount === null) {
        showMessage("withdrawMessage", "Enter a valid amount.", "error");
        return;
    }

    if (amount > currentUser.balance) {
        showMessage(
            "withdrawMessage",
            "Insufficient balance.",
            "error"
        );
        return;
    }

    currentUser.balance = Math.round((currentUser.balance - amount) * 100) / 100;

    addTransaction(
        "Withdrawal",
        amount,
        description || "Cash withdrawal"
    );

    event.target.reset();

    showMessage(
        "withdrawMessage",
        formatMoney(amount) + " withdrawn successfully!"
    );

    showToast("Withdrawal recorded.");
});


// =====================================================
// 16. FUND TRANSFER - NEFT / RTGS / IMPS
// =====================================================

document.getElementById("transferForm").addEventListener("submit", event => {
    event.preventDefault();

    const beneficiary = document.getElementById("beneficiaryName").value.trim();
    const account = document.getElementById("beneficiaryAccount").value.trim();
    const ifsc = document.getElementById("beneficiaryIFSC").value.trim().toUpperCase();
    const method = document.getElementById("transferMethod").value;
    const amount = getAmount("transferAmount");
    const remarks = document.getElementById("transferRemarks").value.trim();

    if (!beneficiary || !account || !ifsc || amount === null) {
        showMessage(
            "transferMessage",
            "Please complete all required fields correctly.",
            "error"
        );
        return;
    }

    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc)) {
        showMessage(
            "transferMessage",
            "Enter a valid-format 11-character IFSC code.",
            "error"
        );
        return;
    }

    if (!/^\d{9,18}$/.test(account)) {
        showMessage(
            "transferMessage",
            "Enter a demo account number containing 9 to 18 digits.",
            "error"
        );
        return;
    }

    if (amount > currentUser.balance) {
        showMessage(
            "transferMessage",
            "Insufficient balance for transfer.",
            "error"
        );
        return;
    }

    if (method === "RTGS" && amount < 200000) {
        showMessage(
            "transferMessage",
            "RTGS demo transfers require a minimum amount of ₹2,00,000.",
            "error"
        );
        return;
    }

    if (method === "NEFT" && amount < 1) {
        showMessage(
            "transferMessage",
            "Enter a valid NEFT amount.",
            "error"
        );
        return;
    }

    currentUser.balance = Math.round((currentUser.balance - amount) * 100) / 100;

    const description =
        method + " transfer to " + beneficiary +
        " (" + account + ")" +
        (remarks ? " - " + remarks : "");

    addTransaction(
        "Transfer",
        amount,
        description,
        method
    );

    event.target.reset();

    showMessage(
        "transferMessage",
        method + " demo transfer recorded successfully. Reference: " +
        currentUser.transactions[0].reference
    );

    showToast(method + " transfer recorded.");
});


// =====================================================
// 17. TRANSACTION HISTORY
// =====================================================

function renderTransactions() {
    const tbody = document.getElementById("transactionTable");

    const search = document.getElementById("transactionSearch")
        .value.toLowerCase().trim();

    const filter = document.getElementById("transactionFilter").value;

    let transactions = currentUser.transactions;

    if (filter !== "All") {
        transactions = transactions.filter(item => item.type === filter);
    }

    if (search) {
        transactions = transactions.filter(item =>
            item.description.toLowerCase().includes(search) ||
            item.reference.toLowerCase().includes(search) ||
            item.date.toLowerCase().includes(search) ||
            item.type.toLowerCase().includes(search)
        );
    }

    tbody.innerHTML = "";

    if (transactions.length === 0) {
        tbody.innerHTML =
            '<tr><td colspan="6">No matching transactions found.</td></tr>';
        return;
    }

    transactions.forEach(item => {
        const row = document.createElement("tr");

        row.innerHTML = `
            <td>${escapeHTML(item.date)}</td>
            <td>${escapeHTML(item.description)}</td>
            <td>${escapeHTML(item.reference)}</td>
            <td class="type-${item.type.toLowerCase()}">
                ${escapeHTML(item.type)}
            </td>
            <td>${escapeHTML(item.method)}</td>
            <td>${formatMoney(item.amount)}</td>
        `;

        tbody.appendChild(row);
    });
}

document.getElementById("transactionSearch").addEventListener("input", renderTransactions);

document.getElementById("transactionFilter").addEventListener("change", renderTransactions);


// =====================================================
// 18. KYC MANAGEMENT
// =====================================================

function updateKYC() {
    if (!currentUser) return;

    const kyc = currentUser.kyc;

    document.getElementById("kycStatus").textContent = kyc.status;

    document.getElementById("dashboardKycStatus").textContent = kyc.status;

    document.getElementById("kycName").value =
        kyc.name || currentUser.name;

    document.getElementById("kycDocumentType").value =
        kyc.documentType || "";

    document.getElementById("kycDocumentNumber").value =
        kyc.documentReference || "";
}

document.getElementById("kycForm").addEventListener("submit", event => {
    event.preventDefault();

    const name = document.getElementById("kycName").value.trim();
    const documentType = document.getElementById("kycDocumentType").value;
    const documentReference =
        document.getElementById("kycDocumentNumber").value.trim();

    if (!name || !documentType || !documentReference) {
        showMessage("kycMessage", "Complete all KYC fields.", "error");
        return;
    }

    currentUser.kyc = {
        status: "Submitted - Demo Pending Review",
        name,
        documentType,
        documentReference
    };

    saveCurrentUser();

    updateKYC();
    updateUserInformation();

    showMessage(
        "kycMessage",
        "Demo KYC information submitted successfully. It has not been verified."
    );

    showToast("Demo KYC submitted.");
});


// =====================================================
// 19. PROFILE MANAGEMENT
// =====================================================

function updateProfile() {
    if (!currentUser) return;

    document.getElementById("profileName").value = currentUser.name;
    document.getElementById("profileEmail").value = currentUser.email;
    document.getElementById("profilePhone").value = currentUser.phone;
}

document.getElementById("profileForm").addEventListener("submit", event => {
    event.preventDefault();

    const name = document.getElementById("profileName").value.trim();
    const email = document.getElementById("profileEmail").value.trim().toLowerCase();
    const phone = document.getElementById("profilePhone").value.trim();

    if (!name || !email || !phone) {
        showMessage("profileMessage", "Complete all profile fields.", "error");
        return;
    }

    if (!/^\d{10}$/.test(phone)) {
        showMessage("profileMessage", "Enter a valid 10-digit demo mobile number.", "error");
        return;
    }

    const users = getUsers();

    const duplicateEmail = users.some(user =>
        user.email === email && user.id !== currentUser.id
    );

    if (duplicateEmail) {
        showMessage(
            "profileMessage",
            "This email address is already used by another customer.",
            "error"
        );
        return;
    }

    currentUser.name = name;
    currentUser.email = email;
    currentUser.phone = phone;

    saveCurrentUser();

    updateUserInformation();
    updateAdmin();

    showMessage("profileMessage", "Profile updated successfully.");

    showToast("Profile updated.");
});


// =====================================================
// 20. ADMIN DASHBOARD
// =====================================================

function updateAdmin() {
    const users = getUsers();

    const totalBalance = users.reduce(
        (sum, user) => sum + user.balance,
        0
    );

    const totalTransactions = users.reduce(
        (sum, user) => sum + user.transactions.length,
        0
    );

    document.getElementById("adminCustomers").textContent = users.length;

    document.getElementById("adminBalance").textContent =
        formatMoney(totalBalance);

    document.getElementById("adminTransactions").textContent =
        totalTransactions;

    const tbody = document.getElementById("adminCustomerTable");

    tbody.innerHTML = "";

    if (users.length === 0) {
        tbody.innerHTML =
            '<tr><td colspan="5">No customer records.</td></tr>';
        return;
    }

    users.forEach(user => {
        const row = document.createElement("tr");

        row.innerHTML = `
            <td>${escapeHTML(user.name)}</td>
            <td>${escapeHTML(user.email)}</td>
            <td>${escapeHTML(user.accountNumber)}</td>
            <td>${escapeHTML(user.accountType)}</td>
            <td>${formatMoney(user.balance)}</td>
        `;

        tbody.appendChild(row);
    });
}


// =====================================================
// 21. REPORTS
// =====================================================

function updateReports() {
    if (!currentUser) return;

    const totals = getTotals(currentUser);

    document.getElementById("reportDeposits").textContent =
        formatMoney(totals.deposits);

    document.getElementById("reportWithdrawals").textContent =
        formatMoney(totals.withdrawals);

    document.getElementById("reportTransfers").textContent =
        formatMoney(totals.transfers);

    const tbody = document.getElementById("reportTable");

    tbody.innerHTML = "";

    const types = ["Deposit", "Withdrawal", "Transfer"];

    types.forEach(type => {
        const transactions = currentUser.transactions.filter(
            item => item.type === type
        );

        const total = transactions.reduce(
            (sum, item) => sum + item.amount,
            0
        );

        const row = document.createElement("tr");

        row.innerHTML = `
            <td>${type}</td>
            <td>${transactions.length}</td>
            <td>${formatMoney(total)}</td>
        `;

        tbody.appendChild(row);
    });
}


// =====================================================
// 22. EXPORT REPORT TO CSV
// =====================================================

document.getElementById("exportReport").addEventListener("click", () => {
    if (!currentUser) return;

    const headers = [
        "Date",
        "Description",
        "Reference ID",
        "Transaction Type",
        "Method",
        "Amount INR"
    ];

    const rows = currentUser.transactions.map(item => [
        item.date,
        item.description,
        item.reference,
        item.type,
        item.method,
        item.amount.toFixed(2)
    ]);

    function csvCell(value) {
        return '"' + String(value ?? "").replace(/"/g, '""') + '"';
    }

    const csvContent = [
        headers,
        ...rows
    ].map(row => row.map(csvCell).join(",")).join("\r\n");

    const blob = new Blob(
        ["\uFEFF" + csvContent],
        { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "Bank_Account_Transaction_Report.csv";

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);

    showToast("CSV report exported.");
});


// =====================================================
// 23. LOGOUT
// =====================================================

document.getElementById("logoutButton").addEventListener("click", () => {
    const confirmed = confirm("Are you sure you want to logout?");

    if (!confirmed) return;

    currentUser = null;

    localStorage.removeItem(STORAGE.CURRENT_USER);

    document.getElementById("appSection").classList.add("hidden");
    document.getElementById("authSection").classList.remove("hidden");

    showLoginForm();

    showToast("You have logged out.");
});


// =====================================================
// 24. APPLICATION STARTUP
// =====================================================

function initializeApplication() {
    const savedUser = loadCurrentUser();

    if (savedUser) {
        currentUser = savedUser;
        openApplication();
    } else {
        document.getElementById("appSection").classList.add("hidden");
        document.getElementById("authSection").classList.remove("hidden");

        showLoginForm();
    }
}

initializeApplication();