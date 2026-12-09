const SHOWS_URL = "https://api.tvmaze.com/shows";
const requests = new Map();

function fetchJson(url) {
	if (!requests.has(url)) {
		requests.set(
			url,
			fetch(url).then((response) => {
				if (!response.ok) {
					throw new Error(`HTTP error ${response.status}`);
				}
				return response.json();
			}),
		);
	}
	return requests.get(url);
}

function renderStatusMessage(rootElem, message, isError = false) {
	rootElem.replaceChildren();

	const status = document.createElement("p");
	status.className = isError
		? "status-message error-message"
		: "status-message loading-message";
	status.setAttribute("role", isError ? "alert" : "status");
	status.textContent = message;

	rootElem.append(status);
}
