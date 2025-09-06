// --- Dashboard logic: Hide all content until login ---
document.addEventListener('DOMContentLoaded', function() {
	const dashboard = document.getElementById('dashboard-overlay');
	const mainApp = document.getElementById('main-app-content');
	const loginBtn = document.getElementById('login-btn');
	if (dashboard && mainApp && loginBtn) {
		mainApp.style.display = 'none';
		dashboard.style.display = 'flex';
		loginBtn.addEventListener('click', function() {
			dashboard.style.display = 'none';
			mainApp.style.display = '';
		});
	}
});
// --- Slide Bar (Sidebar) Logic for #search-bar ---
document.addEventListener('DOMContentLoaded', function() {
  const searchBar = document.getElementById('search-bar');
  const openBtn = document.getElementById('open-search-bar-btn');
  const overlay = document.getElementById('search-bar-overlay');
  // Sidebar close function
  function closeSidebar() {
    if (searchBar && overlay) {
      searchBar.style.transform = 'translateX(-100%)';
      overlay.style.display = 'none';
    }
  }
  if (searchBar && openBtn && overlay) {
    openBtn.addEventListener('click', function() {
      searchBar.style.transform = 'translateX(0)';
      overlay.style.display = 'block';
    });
    overlay.addEventListener('click', closeSidebar);
    // Attach closeSidebar to all sidebar buttons
    [
      'route-btn',
      'search-btn',
      'server-data-btn',
      'satellite-view-btn',
      'tilt-map-btn'
    ].forEach(function(id) {
      const btn = document.getElementById(id);
      if (btn) {
        btn.addEventListener('click', closeSidebar);
      }
    });
  }
});
// --- Map Tilt Feature ---
const tiltMapBtn = document.getElementById('tilt-map-btn');
const mapDiv = document.getElementById('map');
let isTilted = false;
if (tiltMapBtn && mapDiv) {
	tiltMapBtn.addEventListener('click', function() {
		isTilted = !isTilted;
		if (isTilted) {
			mapDiv.style.transform = 'perspective(800px) rotateX(30deg)';
			tiltMapBtn.textContent = 'Untilt';
		} else {
			mapDiv.style.transform = '';
			tiltMapBtn.textContent = 'Tilt';
		}
	});
}
// --- Route Search Feature: FROM and TO input, show shortest route with blue line and markers ---
const routeBtn = document.getElementById('route-btn');
const fromInput = document.getElementById('from-input');
const toInput = document.getElementById('to-input');
const routeInfo = document.getElementById('route-info');
const distanceSpan = document.getElementById('distance');
const durationSpan = document.getElementById('duration');
let routeLine = null;
let fromMarker = null;
let toMarker = null;
if (routeBtn && fromInput && toInput) {
  routeBtn.addEventListener('click', function() {
    let fromQuery = fromInput.value.trim();
    let toQuery = toInput.value.trim();
    if (!fromQuery || !toQuery) {
      info.textContent = 'Please enter both FROM and TO locations.';
      return;
    }
    info.textContent = 'Finding route...';
    // Helper: parse coordinates if user enters them directly
    function parseCoords(str) {
      const m = str.match(/^[\s]*(-?\d+(?:\.\d+)?),[\s]*(-?\d+(?:\.\d+)?)[\s]*$/);
      return m ? [parseFloat(m[1]), parseFloat(m[2])] : null;
    }
    let fromPromise = null;
    let toPromise = null;
    const fromCoordsParsed = parseCoords(fromQuery);
    const toCoordsParsed = parseCoords(toQuery);
    if (fromCoordsParsed) {
      fromPromise = Promise.resolve(fromCoordsParsed);
    } else {
      fromPromise = geocodeLocation(fromQuery);
    }
    if (toCoordsParsed) {
      toPromise = Promise.resolve(toCoordsParsed);
    } else {
      toPromise = geocodeLocation(toQuery);
    }
    Promise.all([fromPromise, toPromise]).then(([fromCoords, toCoords]) => {
      // Remove old markers/route
      if (routeLine) { map.removeLayer(routeLine); routeLine = null; }
      if (fromMarker) { map.removeLayer(fromMarker); fromMarker = null; }
      if (toMarker) { map.removeLayer(toMarker); toMarker = null; }
      // Add new markers
      fromMarker = L.marker(fromCoords, {title: 'From'}).addTo(map);
      toMarker = L.marker(toCoords, {title: 'To'}).addTo(map);
      // Request route from OSRM
      const url = `https://router.project-osrm.org/route/v1/driving/${fromCoords[1]},${fromCoords[0]};${toCoords[1]},${toCoords[0]}?overview=full&geometries=geojson`;
      fetch(url)
        .then(res => res.json())
        .then(data => {
          if (data.routes && data.routes.length > 0) {
            const route = data.routes[0];
            const coords = route.geometry.coordinates.map(c => [c[1], c[0]]);
            routeLine = L.polyline(coords, {color: 'blue', weight: 5, opacity: 0.8}).addTo(map);
            map.fitBounds(routeLine.getBounds(), {padding: [40, 40]});
            // Show distance and duration
            const distKm = (route.distance / 1000).toFixed(2);
            const durationMin = Math.round(route.duration / 60);
            let durationText = '';
            if (durationMin >= 60) {
              const hours = Math.floor(durationMin / 60);
              const mins = durationMin % 60;
              durationText = `Time: ${hours} hr${hours > 1 ? 's' : ''}${mins > 0 ? ' ' + mins + ' min' : ''}`;
            } else {
              durationText = `Time: ${durationMin} min`;
            }
            distanceSpan.textContent = `Distance: ${distKm} km`;
            durationSpan.textContent = durationText;
            routeInfo.style.display = 'flex';
            info.textContent = 'Route found!';
          } else {
            info.textContent = 'No route found.';
            routeInfo.style.display = 'none';
          }
        })
        .catch(() => {
          info.textContent = 'Error fetching route.';
          routeInfo.style.display = 'none';
        });
    }).catch(err => {
      info.textContent = err.message;
      routeInfo.style.display = 'none';
    });
  });
}

// --- Geocode a location name to coordinates using Nominatim ---
function geocodeLocation(query) {
  return fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}`)
    .then(res => res.json())
    .then(data => {
      if (data && data.length > 0) {
        return [parseFloat(data[0].lat), parseFloat(data[0].lon)];
      } else {
        throw new Error('Location not found: ' + query);
      }
    });
}

// --- Map Initialization after Login ---
let mapInitialized = false;
// --- Move Leaflet zoom control to bottom right ---
function initializeMap() {
  if (mapInitialized) return;
  mapInitialized = true;
  window.map = L.map('map', { zoomControl: false, dragging: true, touchZoom: true, scrollWheelZoom: true, doubleClickZoom: true, boxZoom: true, keyboard: true }).setView([20.5937, 78.9629], 5); // Centered on India
  // Always enable dragging and zooming
  window.map.dragging.enable();
  window.map.touchZoom.enable();
  window.map.scrollWheelZoom.enable();
  window.map.doubleClickZoom.enable();
  window.map.boxZoom.enable();
  window.map.keyboard.enable();
  const osmTileLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© OpenStreetMap contributors'
  });
  osmTileLayer.addTo(window.map);
  // Add zoom control to bottom right
  L.control.zoom({ position: 'bottomright' }).addTo(window.map);

  // --- Satellite View Feature (after map creation) ---
  const satelliteViewBtn = document.getElementById('satellite-view-btn');
  let normalTileLayer = osmTileLayer;
  let satelliteTileLayer = null;
  let satelliteLabelsLayer = null;
  let isSatellite = false;
  if (satelliteViewBtn) {
    satelliteViewBtn.addEventListener('click', function() {
      if (!isSatellite) {
        if (!satelliteTileLayer) {
          satelliteTileLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
            maxZoom: 19,
            attribution: 'Tiles © Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
          });
        }
        if (!satelliteLabelsLayer) {
          satelliteLabelsLayer = L.tileLayer('https://services.arcgisonline.com/arcgis/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', {
            maxZoom: 19,
            attribution: 'Labels © Esri',
            pane: 'overlayPane',
            opacity: 1.0
          });
        }
        window.map.removeLayer(normalTileLayer);
        satelliteTileLayer.addTo(window.map);
        satelliteLabelsLayer.addTo(window.map);
        satelliteViewBtn.textContent = 'Normal View';
        isSatellite = true;
      } else {
        window.map.removeLayer(satelliteTileLayer);
        if (satelliteLabelsLayer) window.map.removeLayer(satelliteLabelsLayer);
        normalTileLayer.addTo(window.map);
        satelliteViewBtn.textContent = 'Satellite View';
        isSatellite = false;
      }
    });
  }
  // Marker for user location

  // Info box
  window.info = document.getElementById('info');
  // Function to update marker and map
  window.updatePosition = function(lat, lng, accuracy) {
    if (window.marker) {
      window.marker.setLatLng([lat, lng]);
    } else {
      window.marker = L.marker([lat, lng], {title: 'Your Location'}).addTo(window.map);
    }
    // Remove accuracyCircle if it exists
    if (window.accuracyCircle) {
      window.map.removeLayer(window.accuracyCircle);
      window.accuracyCircle = null;
    }
    // Do NOT create a new accuracyCircle
    window.map.setView([lat, lng], 16);
    window.info.textContent = `Lat: ${lat.toFixed(5)}, Lng: ${lng.toFixed(5)}, Accuracy: ${Math.round(accuracy)}m`;
  };
  // Improved Geolocation tracking
  function handlePosition(pos) {
    var lat = pos.coords.latitude;
    var lng = pos.coords.longitude;
    var accuracy = pos.coords.accuracy;
    window.updatePosition(lat, lng, accuracy);
  }
  function handleError(err) {
    let message = '';
    switch (err.code) {
      case err.PERMISSION_DENIED:
        message = 'Location permission denied. Please allow location access.';
        break;
      case err.POSITION_UNAVAILABLE:
        message = 'Location information is unavailable.';
        break;
      case err.TIMEOUT:
        message = 'Location request timed out. Try again.';
        break;
      default:
        message = 'An unknown error occurred.';
    }
    window.info.textContent = 'Geolocation error: ' + message;
  }
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(handlePosition, handleError, {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 0
    });
    navigator.geolocation.watchPosition(handlePosition, handleError, {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 0
    });
  }
}
// Patch login logic to initialize map after login
(function() {
  const dashboard = document.getElementById('dashboard-overlay');
  const mainApp = document.getElementById('main-app-content');
  const loginBtn = document.getElementById('login-btn');
  if (dashboard && mainApp && loginBtn) {
    loginBtn.addEventListener('click', function() {
      setTimeout(initializeMap, 100); // Wait for DOM to show map div
    });
  }
})();

// --- Search and Fix Location Features ---
let searchMarker = null;
const searchBtn = document.getElementById('search-btn');
const locationInput = document.getElementById('location-input');
const fixLocationBtn = document.getElementById('fix-location-btn');

// Search location and mark it
searchBtn.addEventListener('click', function() {
	const query = locationInput.value.trim();
	if (!query) {
		info.textContent = 'Please enter a location to search.';
		return;
	}
	info.textContent = 'Searching for "' + query + '"...';
	fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}`)
		.then(res => res.json())
		.then(data => {
			if (data && data.length > 0) {
				const lat = parseFloat(data[0].lat);
				const lon = parseFloat(data[0].lon);
				if (searchMarker) {
					searchMarker.setLatLng([lat, lon]);
				} else {
					searchMarker = L.marker([lat, lon], {title: query, icon: L.icon({iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png', iconAnchor: [12, 41]})}).addTo(map);
				}
				searchMarker.bindPopup('Searched Location: ' + query).openPopup();
				map.setView([lat, lon], 16);
				info.textContent = `Found: ${query} (Lat: ${lat.toFixed(5)}, Lng: ${lon.toFixed(5)})`;
			} else {
				info.textContent = 'Location not found.';
			}
		})
		.catch(() => {
			info.textContent = 'Error searching for location.';
		});
});

// Fix to user's current location
fixLocationBtn.addEventListener('click', function() {
	if (marker) {
		map.setView(marker.getLatLng(), 16);
		marker.openPopup && marker.openPopup();
		info.textContent = 'Centered on your current location.';
	} else {
		info.textContent = 'Current location not available yet.';
	}
});

// --- Share My Location Dialog Feature ---
const shareStatusBar = document.getElementById('share-status-bar');
const shareLocationBtn = document.getElementById('share-location-btn');
const shareLocationDialog = document.getElementById('share-location-dialog');
const connectDeviceBtn = document.getElementById('connect-device-btn');
const shareLocationNameInput = document.getElementById('share-location-name');
const closeShareDialogBtn = document.getElementById('close-share-dialog-btn');

if (shareLocationBtn && shareLocationDialog && connectDeviceBtn && closeShareDialogBtn) {
    shareLocationBtn.addEventListener('click', function() {
        shareLocationDialog.style.display = 'flex';
    });

    closeShareDialogBtn.addEventListener('click', function() {
        shareLocationDialog.style.display = 'none';
    });

    connectDeviceBtn.addEventListener('click', function() {
		shareLocationDialog.style.display = 'none';
		const locationName = shareLocationNameInput ? shareLocationNameInput.value.trim() : '';
		if (shareStatusBar) {
			shareStatusBar.style.display = 'block';
			shareStatusBar.textContent = 'Status: Connecting...';
		}
		if (navigator.geolocation) {
			navigator.geolocation.getCurrentPosition(function(pos) {
				const lat = pos.coords.latitude;
				const lng = pos.coords.longitude;
				// Show on map (Leaflet)
				const markerTitle = locationName || 'Shared Location';
				L.marker([lat, lng], {title: markerTitle}).addTo(map)
					.bindPopup(`${markerTitle}<br>Lat: ${lat.toFixed(5)}<br>Lng: ${lng.toFixed(5)}`).openPopup();
				if (typeof info !== 'undefined') {
					info.textContent = `Shared location: ${markerTitle} (Lat ${lat.toFixed(5)}, Lng ${lng.toFixed(5)})`;
				}
				if (shareStatusBar) {
					shareStatusBar.textContent = 'Status: Location shared!';
				}
				// Optionally, send this location to your server here
			}, function(err) {
				if (typeof info !== 'undefined') {
					info.textContent = 'Error getting location: ' + err.message;
				}
				if (shareStatusBar) {
					shareStatusBar.textContent = 'Status: Error sharing location.';
				}
			});
		} else {
			if (typeof info !== 'undefined') {
				info.textContent = 'Geolocation is not supported by your browser.';
			}
			if (shareStatusBar) {
				shareStatusBar.textContent = 'Status: Geolocation not supported.';
			}
		}
    });
}

// --- Server Data Dialog Feature ---
const serverDataBtn = document.getElementById('server-data-btn');
const serverDataDialog = document.getElementById('server-data-dialog');
const serverPasswordInput = document.getElementById('server-password');
const serverDataSubmitBtn = document.getElementById('server-data-submit-btn');
const serverDataCancelBtn = document.getElementById('server-data-cancel-btn');
const serverDataResult = document.getElementById('server-data-result');

if (serverDataBtn && serverDataDialog && serverPasswordInput && serverDataSubmitBtn && serverDataCancelBtn && serverDataResult) {
    serverDataBtn.addEventListener('click', function() {
        serverDataDialog.style.display = 'flex';
        serverPasswordInput.value = '';
        serverDataResult.innerHTML = '';
    });

    serverDataCancelBtn.addEventListener('click', function() {
        serverDataDialog.style.display = 'none';
        serverDataResult.innerHTML = '';
    });

    serverDataSubmitBtn.addEventListener('click', function() {
        const password = serverPasswordInput.value.trim();
        serverDataResult.innerHTML = '<span style="color:#888;">Loading...</span>';
        fetch('http://localhost:3000/view-locations', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ password })
        })
        .then(res => res.json())
        .then(data => {
            if (data.error) {
                serverDataResult.innerHTML = '<span style="color:red;">' + data.error + '</span>';
            } else if (data.locations && data.locations.length > 0) {
                let html = '<table style="width:100%;border-collapse:collapse;">';
                html += '<tr style="background:#f5f5f5;"><th>Name</th><th>Mobile</th><th>Latitude</th><th>Longitude</th><th>Time</th></tr>';
                data.locations.forEach(loc => {
                    html += `<tr><td>${loc.name}</td><td>${loc.mobile}</td><td>${loc.lat}</td><td>${loc.lng}</td><td>${loc.time}</td></tr>`;
                });
                html += '</table>';
                serverDataResult.innerHTML = html;
            } else {
                serverDataResult.innerHTML = '<span style="color:#888;">No location data found.</span>';
            }
        })
        .catch(() => {
            serverDataResult.innerHTML = '<span style="color:red;">Server error.</span>';
        });
    });
}

// --- Live Location Sharing and Tracking ---

let liveShareInterval = null;
let liveFetchInterval = null;
let allUserMarkers = {};

let myMobile = null;
let myName = null;


// --- Persistent Live Tracking State ---
function saveLiveShareState(name, mobile) {
	localStorage.setItem('liveShareState', JSON.stringify({ name, mobile }));
}
function clearLiveShareState() {
	localStorage.removeItem('liveShareState');
}
function getLiveShareState() {
	const state = localStorage.getItem('liveShareState');
	return state ? JSON.parse(state) : null;
}


function startLiveLocationSharing(name, mobile) {
	myMobile = mobile;
	myName = name;
	saveLiveShareState(name, mobile);
	if (liveShareInterval) clearInterval(liveShareInterval);
	liveShareInterval = setInterval(() => {
		if (navigator.geolocation) {
			navigator.geolocation.getCurrentPosition(function(pos) {
				const lat = pos.coords.latitude;
				const lng = pos.coords.longitude;
				fetch('http://172.18.176.1:3000/share-location', {
					method: 'POST',
					headers: {'Content-Type': 'application/json'},
					body: JSON.stringify({ name, mobile, lat, lng })
				});
			});
		}
	}, 2000); // every 2 seconds
}


function stopLiveLocationSharing() {
	if (liveShareInterval) clearInterval(liveShareInterval);
	clearLiveShareState();
}


function startLiveMapUpdates() {
	if (liveFetchInterval) clearInterval(liveFetchInterval);
	liveFetchInterval = setInterval(() => {
		fetch('http://172.18.176.1:3000/view-locations', {
			method: 'POST',
			headers: {'Content-Type': 'application/json'},
			body: JSON.stringify({ password: 'local' })
		})
		.then(res => res.json())
		.then(data => {
			// Remove all old markers from the map
			Object.values(allUserMarkers).forEach(marker => {
				if (marker && map.hasLayer(marker)) map.removeLayer(marker);
			});
			allUserMarkers = {};
			if (data.locations) {
				// Add new markers
				data.locations.forEach(loc => {
					let markerLabel = loc.name;
					let marker;
					if (myMobile && loc.mobile === myMobile) {
						markerLabel = 'You';
						marker = L.marker([loc.lat, loc.lng], {title: markerLabel, icon: L.icon({iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-red.png', iconAnchor: [12, 41]})});
						marker.bindPopup(`<b>You</b><br>Lat: ${loc.lat}<br>Lng: ${loc.lng}<br>Time: ${loc.time}`);
						myLiveMarker = marker;
					} else {
						marker = L.marker([loc.lat, loc.lng], {title: markerLabel});
						marker.bindPopup(`<b>${loc.name}</b><br>Lat: ${loc.lat}<br>Lng: ${loc.lng}<br>Time: ${loc.time}`);
					}
					marker.addTo(map);
					allUserMarkers[loc.mobile] = marker;
				});
			}
		});
	}, 2000); // every 2 seconds
}

function stopLiveMapUpdates() {
    if (liveFetchInterval) clearInterval(liveFetchInterval);
    for (let key in allUserMarkers) {
        map.removeLayer(allUserMarkers[key]);
    }
    allUserMarkers = {};
}


// --- Auto-start live map updates for all users ---
document.addEventListener('DOMContentLoaded', function() {
	startLiveMapUpdates();
	// Auto-resume live sharing if state exists
	const state = getLiveShareState();
	if (state && state.name && state.mobile) {
		startLiveLocationSharing(state.name, state.mobile);
	}
});

// Example: Call startLiveLocationSharing(name, mobile) when user clicks 'Connect'
// and call startLiveMapUpdates() when the map should show all users.

// --- From input: default to user's current location, allow user to change ---
let userLocation = null;
let fromOverridden = false;
// Use the already-declared fromInput
if (fromInput) {
  fromInput.value = 'Your Current Location';
  fromInput.addEventListener('focus', function() {
    if (!fromOverridden && fromInput.value === 'Your Current Location') {
      fromInput.value = '';
    }
    fromOverridden = true;
  });
}
if (navigator.geolocation) {
  navigator.geolocation.getCurrentPosition(function(pos) {
    userLocation = [pos.coords.latitude, pos.coords.longitude];
    if (!fromOverridden && fromInput) {
      fromInput.value = 'Your Current Location';
    }
  });
}
// Patch route logic to resolve 'Your Current Location' to coordinates
if (routeBtn && fromInput && toInput) {
  routeBtn.addEventListener('click', function() {
    let fromQuery = fromInput.value.trim();
    let toQuery = toInput.value.trim();
    if (fromQuery === 'Your Current Location') {
      if (userLocation) {
        fromQuery = userLocation.join(',');
      } else {
        info.textContent = 'Current location not available.';
        return;
      }
    }
    // ...existing code for route finding...
  });
}
