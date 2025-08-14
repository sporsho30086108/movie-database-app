// Dashboard functionality with file upload
let movies = [];
let currentMovie = null;
let selectedFile = null;

document.addEventListener('DOMContentLoaded', function() {
    // Check authentication
    if (!isAuthenticated()) {
        window.location.href = '/login';
        return;
    }

    // Initialize dashboard
    initializeDashboard();
    loadMovies();

    // Event listeners
    document.getElementById('logoutBtn').addEventListener('click', logout);
    document.getElementById('addMovieBtn').addEventListener('click', () => openMovieModal());
    document.getElementById('searchInput').addEventListener('input', handleSearch);
    
    // Modal event listeners
    const modal = document.getElementById('movieModal');
    const closeBtn = modal.querySelector('.close');
    const cancelBtn = document.getElementById('cancelBtn');
    const movieForm = document.getElementById('movieForm');
    
    closeBtn.addEventListener('click', closeMovieModal);
    cancelBtn.addEventListener('click', closeMovieModal);
    movieForm.addEventListener('submit', handleMovieSubmit);
    
    // File upload event listeners
    setupFileUploadListeners();
    
    // Close modal when clicking outside
    window.addEventListener('click', (e) => {
        if (e.target === modal) {
            closeMovieModal();
        }
    });
});

function setupFileUploadListeners() {
    const uploadRadio = document.getElementById('uploadFile');
    const urlRadio = document.getElementById('useUrl');
    const fileUploadSection = document.getElementById('fileUploadSection');
    const urlInputSection = document.getElementById('urlInputSection');
    const dropArea = document.getElementById('dropArea');
    const fileInput = document.getElementById('posterFile');
    const selectFileBtn = document.getElementById('selectFileBtn');
    const removePreviewBtn = document.getElementById('removePreview');
    const posterUrlInput = document.getElementById('posterUrl');

    // Toggle between upload options
    uploadRadio.addEventListener('change', function() {
        if (this.checked) {
            fileUploadSection.style.display = 'block';
            urlInputSection.style.display = 'none';
            resetPreview();
        }
    });

    urlRadio.addEventListener('change', function() {
        if (this.checked) {
            fileUploadSection.style.display = 'none';
            urlInputSection.style.display = 'block';
            resetPreview();
            selectedFile = null;
        }
    });

    // File selection
    selectFileBtn.addEventListener('click', () => fileInput.click());
    dropArea.addEventListener('click', () => fileInput.click());
    
    // File input change
    fileInput.addEventListener('change', handleFileSelect);
    
    // Drag and drop
    dropArea.addEventListener('dragover', handleDragOver);
    dropArea.addEventListener('dragleave', handleDragLeave);
    dropArea.addEventListener('drop', handleFileDrop);
    
    // Remove preview
    removePreviewBtn.addEventListener('click', resetPreview);
    
    // URL input change
    posterUrlInput.addEventListener('input', handleUrlInput);
    posterUrlInput.addEventListener('blur', handleUrlInput);
}

function handleDragOver(e) {
    e.preventDefault();
    e.currentTarget.classList.add('dragover');
}

function handleDragLeave(e) {
    e.preventDefault();
    e.currentTarget.classList.remove('dragover');
}

function handleFileDrop(e) {
    e.preventDefault();
    e.currentTarget.classList.remove('dragover');
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
        const file = files[0];
        if (file.type.startsWith('image/')) {
            selectedFile = file;
            showFilePreview(file);
        } else {
            showUploadError('Please select an image file (JPG, PNG, GIF)');
        }
    }
}

function handleFileSelect(e) {
    const file = e.target.files[0];
    if (file) {
        if (file.type.startsWith('image/')) {
            if (file.size > 5 * 1024 * 1024) { // 5MB limit
                showUploadError('File size must be less than 5MB');
                return;
            }
            selectedFile = file;
            showFilePreview(file);
        } else {
            showUploadError('Please select an image file (JPG, PNG, GIF)');
        }
    }
}

function handleUrlInput(e) {
    const url = e.target.value.trim();
    if (url) {
        // Basic URL validation
        try {
            new URL(url);
            showUrlPreview(url);
        } catch {
            // Invalid URL, clear preview
            document.getElementById('posterPreview').style.display = 'none';
        }
    } else {
        document.getElementById('posterPreview').style.display = 'none';
    }
}

function showFilePreview(file) {
    const reader = new FileReader();
    reader.onload = function(e) {
        const previewImage = document.getElementById('previewImage');
        const posterPreview = document.getElementById('posterPreview');
        
        previewImage.src = e.target.result;
        posterPreview.style.display = 'block';
        
        clearUploadError();
    };
    reader.readAsDataURL(file);
}

function showUrlPreview(url) {
    const previewImage = document.getElementById('previewImage');
    const posterPreview = document.getElementById('posterPreview');
    
    previewImage.src = url;
    previewImage.onload = function() {
        posterPreview.style.display = 'block';
    };
    previewImage.onerror = function() {
        posterPreview.style.display = 'none';
        showUploadError('Unable to load image from URL');
    };
}

function resetPreview() {
    document.getElementById('posterPreview').style.display = 'none';
    document.getElementById('previewImage').src = '';
    document.getElementById('posterFile').value = '';
    document.getElementById('posterUrl').value = '';
    document.getElementById('posterPath').value = '';
    selectedFile = null;
    clearUploadError();
}

function showUploadError(message) {
    clearUploadError();
    const errorDiv = document.createElement('div');
    errorDiv.className = 'upload-error';
    errorDiv.textContent = message;
    document.querySelector('.poster-upload-section').appendChild(errorDiv);
}

function clearUploadError() {
    const existingError = document.querySelector('.upload-error');
    if (existingError) {
        existingError.remove();
    }
}

function showUploadProgress() {
    document.getElementById('uploadProgress').style.display = 'block';
}

function hideUploadProgress() {
    document.getElementById('uploadProgress').style.display = 'none';
}

async function uploadPosterFile() {
    if (!selectedFile) return null;

    const formData = new FormData();
    formData.append('poster', selectedFile);

    try {
        showUploadProgress();
        
        const response = await fetch('/api/upload', {
            method: 'POST',
            body: formData
        });

        hideUploadProgress();

        if (response.ok) {
            const data = await response.json();
            return data.filePath;
        } else {
            const errorData = await response.json();
            throw new Error(errorData.message || 'Upload failed');
        }
    } catch (error) {
        hideUploadProgress();
        console.error('Upload error:', error);
        showUploadError('Failed to upload image: ' + error.message);
        return null;
    }
}

function initializeDashboard() {
    const user = getCurrentUser();
    if (user) {
        document.getElementById('username').textContent = `Welcome, ${user.username}!`;
    }
}

async function loadMovies() {
    try {
        showLoading();
        
        const response = await fetch('/api/movies', {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });

        if (response.ok) {
            movies = await response.json();
            displayMovies(movies);
        } else if (response.status === 401) {
            logout();
        } else {
            throw new Error('Failed to load movies');
        }
    } catch (error) {
        console.error('Error loading movies:', error);
        showError('Failed to load movies. Please refresh the page.');
    }
}

function displayMovies(moviesToShow = movies) {
    const moviesGrid = document.getElementById('moviesGrid');
    
    if (moviesToShow.length === 0) {
        moviesGrid.innerHTML = `
            <div class="empty-state">
                <h3>No movies in your collection yet</h3>
                <p>Start building your movie database by adding your first movie!</p>
                <button class="btn btn-primary" onclick="openMovieModal()">Add Your First Movie</button>
            </div>
        `;
        return;
    }

    moviesGrid.innerHTML = moviesToShow.map(movie => `
        <div class="movie-card fade-in">
            <img src="${movie.poster || 'https://via.placeholder.com/300x450?text=No+Poster'}" 
                 alt="${movie.title}" class="movie-poster" 
                 onerror="this.src='https://via.placeholder.com/300x450?text=No+Poster'">
            
            <div class="movie-info">
                <h3 class="movie-title">${escapeHtml(movie.title)}</h3>
                
                <div class="movie-details">
                    <p><strong>Year:</strong> ${movie.year}</p>
                    <p><strong>Genre:</strong> ${escapeHtml(movie.genre)}</p>
                    <p><strong>Director:</strong> ${escapeHtml(movie.director)}</p>
                </div>
                
                <div class="movie-rating">⭐ ${movie.rating}/10</div>
                
                ${movie.description ? `
                    <div class="movie-description">
                        ${escapeHtml(movie.description)}
                    </div>
                ` : ''}
                
                <div class="movie-actions">
                    <button class="btn btn-secondary btn-small" onclick="editMovie('${movie._id}')">
                        Edit
                    </button>
                    <button class="btn btn-danger btn-small" onclick="deleteMovie('${movie._id}')">
                        Delete
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

function openMovieModal(movie = null) {
    currentMovie = movie;
    const modal = document.getElementById('movieModal');
    const modalTitle = document.getElementById('modalTitle');
    const form = document.getElementById('movieForm');
    
    // Reset form and file upload
    form.reset();
    resetPreview();
    document.getElementById('uploadFile').checked = true;
    document.getElementById('fileUploadSection').style.display = 'block';
    document.getElementById('urlInputSection').style.display = 'none';
    
    if (movie) {
        // Edit mode
        modalTitle.textContent = 'Edit Movie';
        document.getElementById('movieId').value = movie._id;
        document.getElementById('title').value = movie.title;
        document.getElementById('year').value = movie.year;
        document.getElementById('genre').value = movie.genre;
        document.getElementById('director').value = movie.director;
        document.getElementById('rating').value = movie.rating;
        document.getElementById('description').value = movie.description || '';
        
        // Handle existing poster
        if (movie.poster) {
            if (movie.poster.startsWith('http')) {
                // URL poster
                document.getElementById('useUrl').checked = true;
                document.getElementById('fileUploadSection').style.display = 'none';
                document.getElementById('urlInputSection').style.display = 'block';
                document.getElementById('posterUrl').value = movie.poster;
                showUrlPreview(movie.poster);
            } else {
                // Uploaded file poster
                showUrlPreview(movie.poster);
            }
        }
    } else {
        // Add mode
        modalTitle.textContent = 'Add New Movie';
        document.getElementById('movieId').value = '';
        document.getElementById('rating').value = 5;
    }
    
    modal.style.display = 'block';
    document.body.style.overflow = 'hidden';
}

function closeMovieModal() {
    const modal = document.getElementById('movieModal');
    modal.style.display = 'none';
    document.body.style.overflow = 'auto';
    currentMovie = null;
    resetPreview();
    clearUploadError();
    hideUploadProgress();
}

async function handleMovieSubmit(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    let posterPath = '';
    
    // Handle poster upload/URL
    const uploadOption = document.querySelector('input[name="posterOption"]:checked').value;
    
    if (uploadOption === 'upload' && selectedFile) {
        // Upload file
        posterPath = await uploadPosterFile();
        if (!posterPath) {
            return; // Upload failed, error already shown
        }
    } else if (uploadOption === 'url') {
        // Use URL
        posterPath = document.getElementById('posterUrl').value.trim();
    }
    
    const movieData = {
        title: formData.get('title').trim(),
        year: parseInt(formData.get('year')),
        genre: formData.get('genre').trim(),
        director: formData.get('director').trim(),
        rating: parseFloat(formData.get('rating')),
        poster: posterPath,
        description: formData.get('description').trim()
    };

    // Validation
    if (!movieData.title || !movieData.genre || !movieData.director) {
        showUploadError('Please fill in all required fields');
        return;
    }

    if (movieData.year < 1900 || movieData.year > new Date().getFullYear() + 5) {
        showUploadError('Please enter a valid year');
        return;
    }

    if (movieData.rating < 1 || movieData.rating > 10) {
        showUploadError('Rating must be between 1 and 10');
        return;
    }

    try {
        const movieId = document.getElementById('movieId').value;
        const isEdit = !!movieId;
        
        const response = await fetch(`/api/movies${isEdit ? `/${movieId}` : ''}`, {
            method: isEdit ? 'PUT' : 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify(movieData)
        });

        if (response.ok) {
            closeMovieModal();
            await loadMovies();
            showSuccessMessage(isEdit ? 'Movie updated successfully!' : 'Movie added successfully!');
        } else {
            const data = await response.json();
            showUploadError(data.message || 'Failed to save movie');
        }
    } catch (error) {
        console.error('Error saving movie:', error);
        showUploadError('Network error. Please try again.');
    }
}

function editMovie(movieId) {
    const movie = movies.find(m => m._id === movieId);
    if (movie) {
        openMovieModal(movie);
    }
}

async function deleteMovie(movieId) {
    const movie = movies.find(m => m._id === movieId);
    if (!movie) return;
    
    if (!confirm(`Are you sure you want to delete "${movie.title}"?`)) {
        return;
    }

    try {
        const response = await fetch(`/api/movies/${movieId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });

        if (response.ok) {
            await loadMovies();
            showSuccessMessage('Movie deleted successfully!');
        } else {
            const data = await response.json();
            alert(data.message || 'Failed to delete movie');
        }
    } catch (error) {
        console.error('Error deleting movie:', error);
        alert('Network error. Please try again.');
    }
}

function handleSearch(e) {
    const searchTerm = e.target.value.toLowerCase().trim();
    
    if (!searchTerm) {
        displayMovies(movies);
        return;
    }

    const filteredMovies = movies.filter(movie => 
        movie.title.toLowerCase().includes(searchTerm) ||
        movie.genre.toLowerCase().includes(searchTerm) ||
        movie.director.toLowerCase().includes(searchTerm) ||
        movie.year.toString().includes(searchTerm)
    );

    displayMovies(filteredMovies);
}

function showLoading() {
    document.getElementById('moviesGrid').innerHTML = `
        <div class="loading">
            Loading your movies...
        </div>
    `;
}

function showError(message) {
    document.getElementById('moviesGrid').innerHTML = `
        <div class="error-state">
            <h3>Error</h3>
            <p>${message}</p>
            <button class="btn btn-primary" onclick="loadMovies()">Try Again</button>
        </div>
    `;
}

function showSuccessMessage(message) {
    // Create and show temporary success message
    const successDiv = document.createElement('div');
    successDiv.className = 'message success';
    successDiv.textContent = message;
    successDiv.style.position = 'fixed';
    successDiv.style.top = '20px';
    successDiv.style.right = '20px';
    successDiv.style.zIndex = '10000';
    successDiv.style.minWidth = '300px';
    
    document.body.appendChild(successDiv);
    
    setTimeout(() => {
        successDiv.remove();
    }, 3000);
}

function escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, function(m) { return map[m]; });
}

// Auth utility functions
function isAuthenticated() {
    const token = localStorage.getItem('token');
    return !!token;
}

function getCurrentUser() {
    const userStr = localStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
}

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/';
}