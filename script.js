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

async function setup() {
	const rootElem = document.getElementById("root");
	rootElem.replaceChildren();

	const controls = document.createElement("div");
	controls.className = "episode-controls";
	const label = document.createElement("label");
	label.textContent = "Choose a show";
	const showSelect = document.createElement("select");
	const placeholder = document.createElement("option");
	placeholder.value = "";
	placeholder.textContent = "Choose a show";
	showSelect.append(placeholder);
	label.append(showSelect);
	controls.append(label);

	const statusRoot = document.createElement("div");
	const episodeRoot = document.createElement("div");
	rootElem.append(controls, statusRoot, episodeRoot);
	renderStatusMessage(statusRoot, "Loading shows, please wait...");

	let selection = 0;
	async function loadSelectedShow() {
		const currentSelection = ++selection;
		episodeRoot.replaceChildren();
		if (!showSelect.value) {
			renderStatusMessage(statusRoot, "Choose a show to see its episodes.");
			return;
		}
		renderStatusMessage(statusRoot, "Loading episodes, please wait...");
		try {
			const episodes = await fetchJson(
				`${SHOWS_URL}/${showSelect.value}/episodes`,
			);
			if (currentSelection !== selection) return;
			statusRoot.replaceChildren();
			makePageForEpisodes(episodes, episodeRoot);
		} catch (error) {
			if (currentSelection !== selection) return;
			renderStatusMessage(
				statusRoot,
				"Episodes could not be loaded. Please reload the page to try again.",
				true,
			);
		}
	}

	showSelect.addEventListener("change", loadSelectedShow);

	try {
		const shows = await fetchJson(SHOWS_URL);
		shows.sort((a, b) =>
			a.name.localeCompare(b.name, undefined, { sensitivity: "base" }),
		);
		for (const show of shows) {
			const option = document.createElement("option");
			option.value = String(show.id);
			option.textContent = show.name;
			showSelect.append(option);
		}
		if (shows.some((show) => show.id === 82)) {
			showSelect.value = "82";
			await loadSelectedShow();
		} else {
			renderStatusMessage(
				statusRoot,
				shows.length
					? "Choose a show to see its episodes."
					: "No shows available.",
			);
		}
	} catch (error) {
		renderStatusMessage(
			statusRoot,
			"Shows could not be loaded. Please reload the page to try again.",
			true,
		);
	}
}

function formatEpisodeCode(season, episodeNumber) {
	const paddedSeason = String(season).padStart(2, "0");
	const paddedEpisode = String(episodeNumber).padStart(2, "0");
	return `S${paddedSeason}E${paddedEpisode}`;
}

function getPlainSummary(summaryHtml) {
	if (!summaryHtml) {
		return "No summary available.";
	}
	const container = document.createElement("div");
	container.innerHTML = summaryHtml;
	return (container.textContent || "").trim();
}

function matchesEpisodeSearch(name, summary, searchTerm) {
	const search = searchTerm.toLowerCase();
	return (
		name.toLowerCase().includes(search) ||
		summary.toLowerCase().includes(search)
	);
}

function createEpisodeCard(episode) {
	const card = document.createElement("article");
	card.className = "episode-card";

	const code = formatEpisodeCode(episode.season, episode.number);

	const heading = document.createElement("h2");
	heading.textContent = `${episode.name} - ${code}`;

	const meta = document.createElement("p");
	meta.className = "episode-meta";
	meta.textContent = `Season ${episode.season}, Episode ${episode.number} (${code})`;

	const summary = document.createElement("p");
	summary.className = "episode-summary";
	summary.textContent = getPlainSummary(episode.summary);

	card.append(heading, meta);

	if (episode.image && episode.image.medium) {
		const img = document.createElement("img");
		img.src = episode.image.medium;
		img.alt = `${episode.name} (${code})`;
		card.append(img);
	}

	card.append(summary);
	return card;
}

function createAttributionFooter() {
	const footer = document.createElement("footer");
	footer.className = "attribution-footer";

	const text = document.createElement("p");
	text.append("Data originally came from ");

	const link = document.createElement("a");
	link.href = "https://www.tvmaze.com/";
	link.textContent = "TVMaze.com";
	link.target = "_blank";
	link.rel = "noopener noreferrer";

	text.append(link, ".");
	footer.append(text);
	return footer;
}

function makePageForEpisodes(
	episodeList,
	rootElem = document.getElementById("root"),
) {
	rootElem.replaceChildren();

	const header = document.createElement("header");
	const title = document.createElement("h1");
	title.textContent = "TV Show Episodes";

	const count = document.createElement("p");
	count.setAttribute("role", "status");
	count.textContent = `Displaying ${episodeList.length} episode(s)`;

	const controls = document.createElement("div");
	controls.className = "episode-controls";

	const searchLabel = document.createElement("label");
	searchLabel.textContent = "Search episodes";
	const searchInput = document.createElement("input");
	searchInput.type = "search";
	searchLabel.append(searchInput);

	const selectLabel = document.createElement("label");
	selectLabel.textContent = "Jump to episode";
	const episodeSelect = document.createElement("select");
	const placeholder = document.createElement("option");
	placeholder.value = "";
	placeholder.textContent = "Choose an episode";
	episodeSelect.append(placeholder);
	selectLabel.append(episodeSelect);
	controls.append(searchLabel, selectLabel);
	header.append(title, controls, count);

	const episodesList = document.createElement("section");
	episodesList.className = "episodes-list";
	episodesList.setAttribute("aria-label", "Episodes");

	const episodes = episodeList.map((episode) => {
		const card = createEpisodeCard(episode);
		const option = document.createElement("option");
		option.value = String(episode.id);
		option.textContent = `${formatEpisodeCode(episode.season, episode.number)} - ${episode.name}`;
		episodeSelect.append(option);
		episodesList.append(card);
		return {
			episode,
			card,
			summary: episode.summary ? getPlainSummary(episode.summary) : "",
		};
	});

	function updateSearch() {
		let matchingCount = 0;
		for (const {episode, card, summary} of episodes) {
			const matches = matchesEpisodeSearch(
				episode.name,
				summary,
				searchInput.value,
			);
			card.hidden = !matches;
			if (matches) matchingCount++;
		}
		count.textContent = `Displaying ${matchingCount} of ${episodes.length} episode(s)`;
	}

	searchInput.addEventListener("input", updateSearch);
	episodeSelect.addEventListener("change", () => {
		const selected = episodes.find(
			({episode}) => String(episode.id) === episodeSelect.value,
		);
		if (!selected) return;
		searchInput.value = "";
		updateSearch();
		selected.card.scrollIntoView();
		episodeSelect.value = "";
	});

	rootElem.append(header, episodesList, createAttributionFooter());
}
window.onload = setup;
