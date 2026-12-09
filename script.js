const expressionDisplay = document.getElementById("expression");
const resultDisplay = document.getElementById("result");
const previewDisplay = document.getElementById("preview");
const keypad = document.querySelector(".keypad");
const resetButton = document.querySelector(".history-toggle");

let currentInput = "0";
let storedValue = null;
let pendingOperator = null;
let waitingForOperand = false;
let lastOperand = null;
let lastOperator = null;
let hasError = false;
let justCalculated = false;

const operatorSymbols = {
    "+": "+",
    "-": "−",
    "*": "×",
    "/": "÷"
};

function formatNumber(value) {
    if (!Number.isFinite(value)) return "Error";
    const rounded = Number.parseFloat(value.toPrecision(12));
    return new Intl.NumberFormat("en-US", {
        maximumSignificantDigits: 12,
        useGrouping: true
    }).format(rounded);
}

function calculate(left, right, operator) {
    switch (operator) {
        case "+": return left + right;
        case "-": return left - right;
        case "*": return left * right;
        case "/": return right === 0 ? NaN : left / right;
        default: return right;
    }
}

function render() {
    resultDisplay.textContent = hasError ? "Cannot divide by zero" : formatNumber(Number(currentInput));
    resultDisplay.classList.toggle("error", hasError);

    if (pendingOperator !== null && storedValue !== null) {
        expressionDisplay.textContent = `${formatNumber(storedValue)} ${operatorSymbols[pendingOperator]}`;
        if (!waitingForOperand) {
            const preview = calculate(storedValue, Number(currentInput), pendingOperator);
            previewDisplay.textContent = Number.isFinite(preview) ? `= ${formatNumber(preview)}` : "";
        } else {
            previewDisplay.textContent = "";
        }
        return;
    }

    previewDisplay.textContent = "";
    if (justCalculated && lastOperator !== null && lastOperand !== null) {
        expressionDisplay.textContent = `${formatNumber(storedValue)} ${operatorSymbols[lastOperator]} ${formatNumber(lastOperand)} =`;
    } else if (currentInput !== "0" || hasError) {
        expressionDisplay.textContent = " ";
    } else {
        expressionDisplay.textContent = "Ready when you are";
    }
}

function clearError() {
    if (!hasError) return;
    currentInput = "0";
    storedValue = null;
    pendingOperator = null;
    lastOperand = null;
    lastOperator = null;
    hasError = false;
    justCalculated = false;
}

function inputNumber(digit) {
    clearError();
    if (waitingForOperand || justCalculated) {
        currentInput = digit;
        waitingForOperand = false;
        justCalculated = false;
    } else if (currentInput.replace("-", "").replace(".", "").length < 15) {
        currentInput = currentInput === "0" ? digit : currentInput + digit;
    }
    render();
}

function inputDecimal() {
    clearError();
    if (waitingForOperand || justCalculated) {
        currentInput = "0.";
        waitingForOperand = false;
        justCalculated = false;
    } else if (!currentInput.includes(".")) {
        currentInput += ".";
    }
    render();
}

function chooseOperator(operator) {
    if (hasError) clearError();
    const inputValue = Number(currentInput);

    if (pendingOperator !== null && !waitingForOperand) {
        const result = calculate(storedValue, inputValue, pendingOperator);
        if (!Number.isFinite(result)) {
            showError();
            return;
        }
        currentInput = String(Number(result.toPrecision(12)));
        storedValue = result;
    } else if (storedValue === null || justCalculated) {
        storedValue = inputValue;
    }

    pendingOperator = operator;
    waitingForOperand = true;
    justCalculated = false;
    lastOperand = null;
    lastOperator = null;
    keypad.querySelectorAll(".key-operator").forEach((button) => {
        button.classList.toggle("is-selected", button.dataset.operator === operator);
    });
    render();
}

function showError() {
    currentInput = "0";
    storedValue = null;
    pendingOperator = null;
    lastOperand = null;
    lastOperator = null;
    waitingForOperand = false;
    justCalculated = false;
    hasError = true;
    keypad.querySelectorAll(".key-operator").forEach((button) => button.classList.remove("is-selected"));
    render();
}

function equals() {
    if (hasError) return;

    let operator = pendingOperator;
    let left = storedValue;
    let right = Number(currentInput);

    if (operator === null && lastOperator !== null && lastOperand !== null) {
        operator = lastOperator;
        left = Number(currentInput);
        right = lastOperand;
    } else if (operator === null || left === null) {
        return;
    }

    if (waitingForOperand) right = left;
    const result = calculate(left, right, operator);
    if (!Number.isFinite(result)) {
        showError();
        return;
    }

    currentInput = String(Number(result.toPrecision(12)));
    storedValue = result;
    lastOperator = operator;
    lastOperand = right;
    pendingOperator = null;
    waitingForOperand = false;
    justCalculated = true;
    keypad.querySelectorAll(".key-operator").forEach((button) => button.classList.remove("is-selected"));
    render();
}

function clearAll() {
    currentInput = "0";
    storedValue = null;
    pendingOperator = null;
    waitingForOperand = false;
    lastOperand = null;
    lastOperator = null;
    hasError = false;
    justCalculated = false;
    keypad.querySelectorAll(".key-operator").forEach((button) => button.classList.remove("is-selected"));
    render();
}

function deleteDigit() {
    if (hasError) {
        clearAll();
        return;
    }
    if (waitingForOperand || justCalculated) return;
    currentInput = currentInput.length > 1 ? currentInput.slice(0, -1) : "0";
    if (currentInput === "-") currentInput = "0";
    render();
}

function changeSign() {
    if (hasError) return;
    currentInput = String(Number(currentInput) * -1);
    if (pendingOperator === null) justCalculated = false;
    render();
}

function percent() {
    if (hasError) return;
    currentInput = String(Number(currentInput) / 100);
    waitingForOperand = false;
    justCalculated = false;
    render();
}

keypad.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;

    if (button.dataset.number !== undefined) inputNumber(button.dataset.number);
    else if (button.dataset.operator) chooseOperator(button.dataset.operator);
    else {
        switch (button.dataset.action) {
            case "clear": clearAll(); break;
            case "delete": deleteDigit(); break;
            case "decimal": inputDecimal(); break;
            case "sign": changeSign(); break;
            case "percent": percent(); break;
            case "equals": equals(); break;
            default: break;
        }
    }

    button.classList.add("pressed");
    window.setTimeout(() => button.classList.remove("pressed"), 120);
});

resetButton.addEventListener("click", clearAll);

document.addEventListener("keydown", (event) => {
    if (/^\d$/.test(event.key)) {
        inputNumber(event.key);
    } else if (event.key === "." || event.key === ",") {
        inputDecimal();
    } else if (["+", "-", "*", "/"].includes(event.key)) {
        chooseOperator(event.key);
    } else if (event.key === "Enter" || event.key === "=") {
        event.preventDefault();
        equals();
    } else if (event.key === "Backspace") {
        deleteDigit();
    } else if (event.key === "Escape") {
        clearAll();
    } else if (event.key === "%") {
        percent();
    }
});

render();
