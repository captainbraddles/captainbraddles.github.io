const DEFAULT_PHOTO = 'images/Official%20Logo.png'; // shown when someone has no photo

const esc = s => String(s ?? '').replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

document.addEventListener('DOMContentLoaded', async () => {
    try {
        await loadParticipants();
    } catch (error) {
        console.error('Error loading participants:', error);
    } finally {
        hideLoader();
        showContent();
    }
});

function hideLoader() {
    const loader = document.getElementById('loader');
    if (loader) loader.style.display = 'none';
}

function showContent() {
    const content = document.getElementById('content');
    if (content) content.style.display = 'block';
}

async function loadParticipants() {
    // Newest season in the database
    const { data: seasons, error: sErr } = await db
        .from('seasons').select('id, name')
        .order('id', { ascending: false }).limit(1);
    if (sErr) throw sErr;
    if (!seasons.length) return;
    const season = seasons[0];

    const title = document.getElementById('participants-title');
    if (title) title.textContent = `Meet your ${season.name} SportsMasters!`;

    // Everyone entered in that season, with their public profile
    const { data, error } = await db
        .from('season_entries')
        .select('participants(name, participant_profiles(nickname, bio, photo_url))')
        .eq('season_id', season.id);
    if (error) throw error;

    const people = data.map(row => {
        const p = row.participants;
        const prof = Array.isArray(p.participant_profiles)
            ? p.participant_profiles[0] : p.participant_profiles;
        return {
            name: p.name,
            nickname: prof?.nickname,
            bio: prof?.bio,
            photo: prof?.photo_url
        };
    }).sort((a, b) => a.name.localeCompare(b.name));

    const container = document.getElementById('participants');
    if (!container) return;

    container.innerHTML = people.map(p => {
        const photo = esc((p.photo || DEFAULT_PHOTO).trim().replace(/ /g, '%20'));
        const tag = p.nickname ? `
                    <div class="cs-tag">
                        <img class="cs-icon" aria-hidden="true"
                            src="https://csimg.nyc3.cdn.digitaloceanspaces.com/Icons/fire.svg"
                            decoding="async" alt="" width="15" height="15" />
                        ${esc(p.nickname)}
                    </div>` : '';
        return `
            <li class="cs-item">
                <div class="cs-flex">
                    <picture class="cs-picture">
                        <img class="participant-image" src="${photo}" alt="${esc(p.name)}" loading="lazy" />
                    </picture>${tag}
                </div>
                <div class="cs-info">
                    <h3 class="cs-h3">${esc(p.name)}</h3>
                    <span class="cs-ages">${esc(p.bio || '')}</span>
                </div>
            </li>`;
    }).join('');
}