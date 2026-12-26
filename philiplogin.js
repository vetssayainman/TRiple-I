let pangalan = 'PHILIP_Admin';
let susi = 'PHILIP@123!';

function verify(event) {

    event.preventDefault();

    let username = document.getElementById("username").value;
    let password = document.getElementById("password").value;

    if (username === pangalan && password === susi) {

        window.location.href = "philip.html";

    } else {
        alert("Incorrect username or password!");
    }
}