let pangalan = 'SPCS_Admin';
let susi = 'SPCS@123!';

function verify(event) {

    event.preventDefault();

    let username = document.getElementById("username").value;
    let password = document.getElementById("password").value;

    if (username === pangalan && password === susi) {

        window.location.href = "create.html";

    } else {
        alert("Incorrect username or password!");
    }
}