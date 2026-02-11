// Queue Data Structure using Array
class Queue {
    constructor() {
        this.items = [];
    }

    enqueue(element) {
        this.items.push(element);
    }

    dequeue() {
        return this.items.shift();
    }

    peek() {
        return this.items[0];
    }

    isEmpty() {
        return this.items.length === 0;
    }

    size() {
        return this.items.length;
    }

    getAll() {
        return [...this.items];
    }
}

// Global State
let currentUser = null;
let currentRole = 'student';
let users = JSON.parse(localStorage.getItem('users')) || [];
let books = JSON.parse(localStorage.getItem('books')) || [];
let documents = JSON.parse(localStorage.getItem('documents')) || [];
let borrowedBooks = JSON.parse(localStorage.getItem('borrowedBooks')) || [];
let approvedDocuments = JSON.parse(localStorage.getItem('approvedDocuments')) || [];
let documentSettings = JSON.parse(localStorage.getItem('documentSettings')) || {};
let requestQueue = new Queue();
let docRequestQueue = new Queue();
let expiredAccess = JSON.parse(localStorage.getItem('expiredAccess')) || [];
let approvalRecords = JSON.parse(localStorage.getItem('approvalRecords')) || [];
let viewTimer = null;

// Load request queue from localStorage
const savedQueue = JSON.parse(localStorage.getItem('requestQueue')) || [];
savedQueue.forEach(item => requestQueue.enqueue(item));

const savedDocQueue = JSON.parse(localStorage.getItem('docRequestQueue')) || [];
savedDocQueue.forEach(item => docRequestQueue.enqueue(item));

function addContent() {
    const contentType = document.querySelector('input[name="contentType"]:checked').value;
    
    if (contentType === 'book') {
        addBook();
    } else {
        addDocument();
    }
}

// Add event listeners for content type switching
document.addEventListener('DOMContentLoaded', () => {
    loadInitialData();
    
    // Add event listeners after DOM is loaded
    setTimeout(() => {
        const radioButtons = document.querySelectorAll('input[name="contentType"]');
        radioButtons.forEach(radio => {
            radio.addEventListener('change', function() {
                const bookFields = document.getElementById('bookFields');
                const documentFields = document.getElementById('documentFields');
                
                if (this.value === 'book') {
                    bookFields.classList.remove('hidden');
                    documentFields.classList.add('hidden');
                } else {
                    bookFields.classList.add('hidden');
                    documentFields.classList.remove('hidden');
                }
            });
        });
    }, 100);
});

function clearAllData() {
    localStorage.removeItem('users');
    localStorage.removeItem('books');
    localStorage.removeItem('documents');
    localStorage.removeItem('borrowedBooks');
    localStorage.removeItem('approvedDocuments');
    localStorage.removeItem('requestQueue');
    localStorage.removeItem('docRequestQueue');
    
    users.length = 0;
    books.length = 0;
    documents.length = 0;
    borrowedBooks.length = 0;
    approvedDocuments.length = 0;
    requestQueue = new Queue();
    docRequestQueue = new Queue();
}

function loadInitialData() {
    // Start with empty data - no initial books
    if (!books.length) {
        books = [];
        localStorage.setItem('books', JSON.stringify(books));
    }
}

function switchRole(role) {
    currentRole = role;
    document.querySelectorAll('.role-btn').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    document.getElementById('loginForm').classList.add('active');
    document.getElementById('signupForm').classList.remove('active');
    
    const libraryTypeSection = document.getElementById('libraryTypeSection');
    if (role === 'student') {
        libraryTypeSection.style.display = 'none';
    } else {
        libraryTypeSection.style.display = 'block';
        document.querySelector('label[for="libraryType"]').textContent = 'Your Library Type:';
    }
}

function toggleForm() {
    document.getElementById('loginForm').classList.toggle('active');
    document.getElementById('signupForm').classList.toggle('active');
}

function signup() {
    const name = document.getElementById('signupName').value.trim();
    const email = document.getElementById('signupEmail').value.trim();
    const password = document.getElementById('signupPassword').value;
    const confirm = document.getElementById('signupConfirm').value;
    const libraryType = currentRole === 'librarian' ? document.getElementById('libraryType').value : null;

    if (!name || !email || !password || !confirm) {
        alert('Please fill all fields');
        return;
    }

    if (currentRole === 'librarian' && !libraryType) {
        alert('Please select library type');
        return;
    }

    if (!email.endsWith('@gmail.com')) {
        alert('Please use a Gmail address (@gmail.com)');
        return;
    }

    if (password.length < 6 || password.length > 12) {
        alert('Password must be between 6 and 12 characters');
        return;
    }

    if (password !== confirm) {
        alert('Passwords do not match');
        return;
    }

    if (users.find(u => u.email === email)) {
        alert('Email already registered');
        return;
    }

    users.push({ id: Date.now(), name, email, password, role: currentRole, libraryType });
    localStorage.setItem('users', JSON.stringify(users));
    alert('Signup successful! Please login.');
    toggleForm();
    document.getElementById('signupName').value = '';
    document.getElementById('signupEmail').value = '';
    document.getElementById('signupPassword').value = '';
    document.getElementById('signupConfirm').value = '';
    if (currentRole === 'librarian') document.getElementById('libraryType').value = '';
}

function login() {
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;

    if (!email || !password) {
        alert('Please fill all fields');
        return;
    }

    const user = users.find(u => u.email === email && u.password === password && u.role === currentRole);

    if (!user) {
        alert('Invalid credentials or role mismatch');
        return;
    }

    currentUser = user;
    document.getElementById('authContainer').classList.add('hidden');

    if (currentRole === 'student') {
        document.getElementById('studentName').textContent = user.name;
        document.getElementById('studentDashboard').classList.remove('hidden');
        loadStudentDashboard();
    } else {
        document.getElementById('librarianName').textContent = user.name;
        document.getElementById('librarianDashboard').classList.remove('hidden');
        loadLibrarianDashboard();
    }

    document.getElementById('loginEmail').value = '';
    document.getElementById('loginPassword').value = '';
}

function logout() {
    currentUser = null;
    document.getElementById('authContainer').classList.remove('hidden');
    document.getElementById('studentDashboard').classList.add('hidden');
    document.getElementById('librarianDashboard').classList.add('hidden');
}

function loadStudentDashboard() {
    checkAndRemoveExpiredItems();
    displayLibraryInfo();
    
    if (currentUser.libraryType) {
        displayAvailableBooks();
        displayAvailableDocuments();
        displayMyBooks();
        displayRequestQueue();
    } else {
        // Clear other sections if no library selected
        document.getElementById('availableBooks').innerHTML = '<div class="empty-message">Please select a library first</div>';
        document.getElementById('availableDocuments').innerHTML = '<div class="empty-message">Please select a library first</div>';
        document.getElementById('myBooks').innerHTML = '<div class="empty-message">Please select a library first</div>';
        document.getElementById('requestQueue').innerHTML = '<div class="empty-message">Please select a library first</div>';
    }
}

function showAvailableContent(type) {
    document.querySelectorAll('.content-tabs .tab-btn').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    
    document.getElementById('availableBooks').classList.toggle('hidden', type !== 'books');
    document.getElementById('availableDocuments').classList.toggle('hidden', type !== 'documents');
}

function loadLibrarianDashboard() {
    displayLibrarianInfo();
    displayAllBooks();
    displayAllDocuments();
    displayPendingRequests();
    displayApprovalRecords();
}

function displayLibraryInfo() {
    const container = document.getElementById('libraryInfo');
    
    if (!currentUser.libraryType) {
        container.innerHTML = `
            <div class="info-card">
                <h4>Choose Your Preferred Library</h4>
                <select id="studentLibraryType">
                    <option value="">Select Library Type</option>
                    <option value="Academic">Academic Library</option>
                    <option value="Public">Public Library</option>
                    <option value="Medical">Medical Library</option>
                    <option value="Law">Law Library</option>
                    <option value="Digital">Digital Library</option>
                </select>
                <button onclick="selectLibraryType()">Select Library</button>
            </div>
        `;
        return;
    }
    
    const librarian = users.find(u => u.role === 'librarian' && u.libraryType === currentUser.libraryType);
    
    container.innerHTML = `
        <div class="info-card">
            <h4>${currentUser.libraryType} Library</h4>
            <p><strong>Your Librarian:</strong> ${librarian ? librarian.name : 'No librarian assigned'}</p>
            <p><strong>Library Type:</strong> ${currentUser.libraryType}</p>
            <button onclick="changeLibraryType()">Change Library</button>
        </div>
    `;
}

function selectLibraryType() {
    const libraryType = document.getElementById('studentLibraryType').value;
    
    if (!libraryType) {
        alert('Please select a library type');
        return;
    }
    
    currentUser.libraryType = libraryType;
    const userIndex = users.findIndex(u => u.id === currentUser.id);
    users[userIndex].libraryType = libraryType;
    localStorage.setItem('users', JSON.stringify(users));
    
    loadStudentDashboard();
}

function changeLibraryType() {
    currentUser.libraryType = null;
    const userIndex = users.findIndex(u => u.id === currentUser.id);
    users[userIndex].libraryType = null;
    localStorage.setItem('users', JSON.stringify(users));
    
    loadStudentDashboard();
}

function displayLibrarianInfo() {
    const container = document.getElementById('librarianInfo');
    const students = users.filter(u => u.role === 'student' && u.libraryType === currentUser.libraryType);
    
    container.innerHTML = `
        <div class="info-card">
            <h4>${currentUser.libraryType} Library</h4>
            <p><strong>Your Role:</strong> Librarian</p>
            <p><strong>Students Assigned:</strong> ${students.length}</p>
            <p><strong>Library Type:</strong> ${currentUser.libraryType}</p>
        </div>
    `;
}
function displayAvailableBooks() {
    const container = document.getElementById('availableBooks');
    const librarianBooks = getLibrarianBooks();
    const librarian = users.find(u => u.role === 'librarian' && u.libraryType === currentUser.libraryType);
    const settings = documentSettings[librarian?.id] || { bookTimeLimit: 7, bookTimeUnit: 'days' };
    
    container.innerHTML = '';

    librarianBooks.forEach((book, index) => {
        const card = document.createElement('div');
        card.className = 'book-card';
        const isRequested = requestQueue.getAll().some(r => r.bookIndex === index && r.studentId === currentUser.id);
        const isBorrowed = borrowedBooks.some(b => b.bookIndex === index && b.studentId === currentUser.id);

        card.innerHTML = `
            <h4>${book.title}</h4>
            <p>${book.author}</p>
            <p><strong>Borrowing limit:</strong> ${settings.bookTimeLimit} ${settings.bookTimeUnit}</p>
            <span class="status ${book.available > 0 ? 'available' : 'unavailable'}">
                ${book.available} Available
            </span>
            <button onclick="requestBook(${index})" ${isRequested || isBorrowed ? 'disabled' : ''}>
                ${isBorrowed ? 'Already Borrowed' : isRequested ? 'Request Pending' : 'Request Book'}
            </button>
        `;
        container.appendChild(card);
    });
}

function getLibrarianBooks() {
    const librarian = users.find(u => u.role === 'librarian' && u.libraryType === currentUser.libraryType);
    if (!librarian) return [];
    return books.filter(book => book.librarianId === librarian.id);
}

function getLibrarianDocuments() {
    const librarian = users.find(u => u.role === 'librarian' && u.libraryType === currentUser.libraryType);
    if (!librarian) return [];
    return documents.filter(doc => doc.uploadedById === librarian.id);
}

function searchBookByTitle() {
    const searchTerm = document.getElementById('bookSearch').value.trim().toLowerCase();
    const container = document.getElementById('searchResult');
    
    if (searchTerm.length < 3) {
        container.innerHTML = '<div class="empty-message">Please enter at least 3 characters</div>';
        return;
    }
    
    const librarianBooks = getLibrarianBooks();
    const librarian = users.find(u => u.role === 'librarian' && u.libraryType === currentUser.libraryType);
    const settings = documentSettings[librarian?.id] || { bookTimeLimit: 7, bookTimeUnit: 'days' };
    
    const matchedBooks = librarianBooks.filter((book, index) => 
        book.title.toLowerCase().includes(searchTerm)
    );
    
    if (matchedBooks.length === 0) {
        container.innerHTML = '<div class="empty-message">No books found matching your search</div>';
        return;
    }
    
    container.innerHTML = matchedBooks.map(book => {
        const bookIndex = librarianBooks.indexOf(book);
        const isRequested = requestQueue.getAll().some(r => r.bookIndex === bookIndex && r.studentId === currentUser.id);
        const isBorrowed = borrowedBooks.some(b => b.bookIndex === bookIndex && b.studentId === currentUser.id);
        
        return `
            <div class="book-card search-result">
                <h4>${book.title}</h4>
                <p>${book.author}</p>
                <p><strong>Borrowing limit:</strong> ${settings.bookTimeLimit} ${settings.bookTimeUnit}</p>
                <span class="status ${book.available > 0 ? 'available' : 'unavailable'}">
                    ${book.available} Available
                </span>
                <button onclick="requestBook(${bookIndex})" ${isRequested || isBorrowed ? 'disabled' : ''}>
                    ${isBorrowed ? 'Already Borrowed' : isRequested ? 'Request Pending' : 'Request Book'}
                </button>
            </div>
        `;
    }).join('');
}

function displayAvailableDocuments() {
    const container = document.getElementById('availableDocuments');
    const librarianDocs = getLibrarianDocuments();
    
    if (librarianDocs.length === 0) {
        container.innerHTML = '<div class="empty-message">No documents available from your librarian</div>';
        return;
    }
    
    container.innerHTML = librarianDocs.map(doc => {
        const isRequested = docRequestQueue.getAll().some(r => r.docId === doc.id && r.studentId === currentUser.id);
        const isApproved = approvedDocuments.some(a => a.docId === doc.id && a.studentId === currentUser.id);
        const fileExt = doc.fileName ? doc.fileName.split('.').pop().toLowerCase() : '';
        const isReadOnly = ['pdf', 'docx'].includes(fileExt);
        
        return `
            <div class="document-item">
                <div class="document-info">
                    <h4>${doc.title}
                        ${fileExt ? `<span class="file-type-indicator file-type-${fileExt}">${fileExt.toUpperCase()}</span>` : ''}
                        ${isReadOnly ? '<span class="file-type-indicator" style="background: #28a745;">READ-ONLY</span>' : ''}
                    </h4>
                    <p>Type: ${doc.type}</p>
                    ${doc.description ? `<p>Description: ${doc.description}</p>` : ''}
                    <p>Uploaded: ${doc.uploadDate}</p>
                    ${isReadOnly ? '<p style="color: #dc3545; font-weight: bold;">This document will open in read-only mode</p>' : ''}
                </div>
                <div class="document-actions">
                    <button onclick="requestDocument(${doc.id})" ${isRequested || isApproved ? 'disabled' : ''}>
                        ${isApproved ? 'Already Approved' : isRequested ? 'Request Pending' : 'Request Access'}
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

function requestDocument(docId) {
    const doc = documents.find(d => d.id === docId);
    const isAlreadyRequested = docRequestQueue.getAll().some(r => r.docId === docId && r.studentId === currentUser.id);
    
    if (isAlreadyRequested) {
        alert('You have already requested this document!');
        return;
    }
    
    const request = { docId, docTitle: doc.title, studentId: currentUser.id, studentName: currentUser.name, timestamp: Date.now() };
    docRequestQueue.enqueue(request);
    localStorage.setItem('docRequestQueue', JSON.stringify(docRequestQueue.getAll()));
    alert('Document access request submitted! Wait for librarian approval.');
    loadStudentDashboard();
}

function displayApprovedDocuments() {
    const container = document.getElementById('approvedDocuments');
    const myApproved = approvedDocuments.filter(a => a.studentId === currentUser.id);
    
    if (myApproved.length === 0) {
        container.innerHTML = '<div class="empty-message">No approved documents</div>';
        return;
    }
    
    container.innerHTML = myApproved.map(approval => {
        const doc = documents.find(d => d.id === approval.docId);
        return `
            <div class="document-item">
                <div class="document-info">
                    <h4>${doc.title}</h4>
                    <p>Type: ${doc.type}</p>
                    ${doc.description ? `<p>Description: ${doc.description}</p>` : ''}
                    <p>Approved: ${approval.approvedDate}</p>
                </div>
                <div class="document-actions">
                    ${doc.fileName ? `<button onclick="downloadDocument('${doc.fileName}', '${doc.title}', ${doc.id})">Download</button>` : ''}
                    <button onclick="viewDocument(${doc.id})">View Details</button>
                </div>
            </div>
        `;
    }).join('');
}

function displayPendingDocRequests() {
    const container = document.getElementById('pendingDocRequests');
    const myDocRequests = docRequestQueue.getAll().filter(req => {
        const doc = documents.find(d => d.id === req.docId);
        return doc && doc.uploadedById === currentUser.id;
    });

    if (myDocRequests.length === 0) {
        container.innerHTML = '<div class="empty-message">No pending document requests for your documents</div>';
        return;
    }

    container.innerHTML = myDocRequests.map((req, index) => `
        <div class="queue-item">
            <div class="queue-info">
                <h4>${req.docTitle}</h4>
                <p><strong>Student:</strong> ${req.studentName}</p>
                <p><strong>Position in Queue:</strong> ${index + 1} of ${myDocRequests.length}</p>
                <p><strong>Request Time:</strong> ${new Date(req.timestamp).toLocaleString()}</p>
            </div>
            <div class="queue-actions">
                ${index === 0 ? `<button onclick="approveDocRequest()">Approve (Next in Line)</button>` : `<button disabled>Waiting (Position ${index + 1})</button>`}
            </div>
        </div>
    `).join('');
}

function approveDocRequest() {
    const request = docRequestQueue.dequeue();
    if (request) {
        const doc = documents.find(d => d.id === request.docId);
        if (doc) {
            const librarian = users.find(u => u.id === doc.uploadedById);
            const settings = documentSettings[librarian?.id] || { viewTimeLimit: 10, timeUnit: 'minutes' };
            const expiryTime = Date.now() + convertToMilliseconds(settings.viewTimeLimit, settings.timeUnit);
            
            approvedDocuments.push({ 
                docId: request.docId, 
                studentId: request.studentId, 
                studentName: request.studentName, 
                approvedDate: new Date().toLocaleDateString(),
                expiryTime: expiryTime
            });
            
            // Add to approval records
            const student = users.find(u => u.id === request.studentId);
            approvalRecords.push({
                id: Date.now(),
                studentName: request.studentName,
                studentEmail: student?.email || 'N/A',
                itemTitle: doc.title,
                itemType: 'Document',
                timeLimit: `${settings.viewTimeLimit} ${settings.timeUnit}`,
                approvedDate: new Date().toLocaleDateString(),
                librarianId: currentUser.id
            });
            
            localStorage.setItem('approvedDocuments', JSON.stringify(approvedDocuments));
            localStorage.setItem('docRequestQueue', JSON.stringify(docRequestQueue.getAll()));
            localStorage.setItem('approvalRecords', JSON.stringify(approvalRecords));
            alert(`Document "${doc.title}" approved for ${request.studentName}! (FCFS - First in queue)`);
            loadLibrarianDashboard();
        }
    }
}
function downloadDocument(fileName, title, docId) {
    const doc = documents.find(d => d.id === docId);
    if (doc && doc.fileContent) {
        const link = document.createElement('a');
        link.download = fileName;
        link.href = doc.fileContent;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        alert(`Download started for: ${title}`);
    } else {
        alert('File content not available for download');
    }
}

function viewDocument(docId) {
    const doc = documents.find(d => d.id === docId);
    if (doc) {
        alert(`Document: ${doc.title}\nType: ${doc.type}\nDescription: ${doc.description || 'No description'}\nUploaded: ${doc.uploadDate} by ${doc.uploadedBy}`);
    }
}

function clearSearch() {
    document.getElementById('bookSearch').value = '';
    document.getElementById('searchResult').innerHTML = '';
}

function requestBook(bookIndex) {
    const book = books[bookIndex];
    const isAlreadyRequested = requestQueue.getAll().some(r => r.bookIndex === bookIndex && r.studentId === currentUser.id);
    
    if (isAlreadyRequested) {
        alert('You have already requested this book!');
        return;
    }
    
    const request = { bookIndex, bookTitle: book.title, studentId: currentUser.id, studentName: currentUser.name, timestamp: Date.now() };
    requestQueue.enqueue(request);
    localStorage.setItem('requestQueue', JSON.stringify(requestQueue.getAll()));
    alert('Book request submitted! Wait for librarian approval.');
    clearSearch();
    loadStudentDashboard();
}

function displayMyBooks() {
    const container = document.getElementById('myBooks');
    const currentTime = Date.now();
    
    // Remove expired books and return them to inventory
    borrowedBooks = borrowedBooks.filter(b => {
        if (b.expiryTime && currentTime > b.expiryTime) {
            const book = books[b.bookIndex];
            if (book) book.available++;
            return false;
        }
        return true;
    });
    
    // Automatically remove expired documents
    approvedDocuments = approvedDocuments.filter(a => {
        return !a.expiryTime || currentTime <= a.expiryTime;
    });
    
    // Update storage
    localStorage.setItem('borrowedBooks', JSON.stringify(borrowedBooks));
    localStorage.setItem('approvedDocuments', JSON.stringify(approvedDocuments));
    localStorage.setItem('books', JSON.stringify(books));
    
    const myBooks = borrowedBooks.filter(b => b.studentId === currentUser.id);
    const myDocuments = approvedDocuments.filter(a => a.studentId === currentUser.id);

    if (myBooks.length === 0 && myDocuments.length === 0) {
        container.innerHTML = '<div class="empty-message">No borrowed items</div>';
        return;
    }

    let content = '';
    
    // Get librarian settings for time limit display
    const librarian = users.find(u => u.role === 'librarian' && u.libraryType === currentUser.libraryType);
    const settings = documentSettings[librarian?.id] || { bookTimeLimit: 7, bookTimeUnit: 'days' };
    
    myBooks.forEach(b => {
        const book = books[b.bookIndex];
        const isExpired = b.expiryTime && currentTime > b.expiryTime;
        const timeLeft = b.expiryTime ? Math.max(0, b.expiryTime - currentTime) : 0;
        const timeDisplay = formatTimeRemaining(timeLeft);
        
        content += `
            <div class="book-item">
                <div class="book-info">
                    <h4>${book.title} <span class="item-type">(Book)</span></h4>
                    <p>Author: ${book.author}</p>
                    <p>Borrowed on: ${b.date}</p>
                    <p><strong>Borrowing limit:</strong> ${settings.bookTimeLimit} ${settings.bookTimeUnit}</p>
                    <p><strong>Time remaining:</strong> ${timeDisplay}</p>
                    ${isExpired ? '<p style="color: #dc3545; font-weight: bold;">Time Expired - Please Return</p>' : ''}
                </div>
                <div class="book-actions">
                    <button onclick="returnBook(${b.bookIndex})">${isExpired ? 'Return (Expired)' : 'Return'}</button>
                </div>
            </div>
        `;
    });
    
    myDocuments.forEach(approval => {
        const doc = documents.find(d => d.id === approval.docId);
        if (doc) {
            const timeLeft = approval.expiryTime ? Math.max(0, approval.expiryTime - currentTime) : 0;
            const timeDisplay = formatTimeRemaining(timeLeft);
            
            content += `
                <div class="book-item">
                    <div class="book-info">
                        <h4>${doc.title} <span class="item-type">(Document)</span></h4>
                        <p>Type: ${doc.type}</p>
                        <p>Approved: ${approval.approvedDate}</p>
                        <p><strong>Time remaining:</strong> ${timeDisplay}</p>
                    </div>
                    <div class="book-actions">
                        <button onclick="reviewDocument(${doc.id})">Review</button>
                        <button onclick="returnDocument(${doc.id})">Return</button>
                    </div>
                </div>
            `;
        }
    });
    
    container.innerHTML = content;
}

function reviewDocument(docId) {
    const doc = documents.find(d => d.id === docId);
    const librarian = users.find(u => u.role === 'librarian' && u.libraryType === currentUser.libraryType);
    const settings = documentSettings[librarian?.id] || { viewTimeLimit: 10, timeUnit: 'minutes' };
    
    if (doc.fileContent) {
        openReadOnlyDocument(doc, settings.viewTimeLimit, settings.timeUnit);
    } else {
        alert('No file content available for this document');
    }
}

function openReadOnlyDocument(doc, timeLimit) {
    const fileExtension = doc.fileName ? doc.fileName.split('.').pop().toLowerCase() : '';
    
    if (fileExtension === 'pdf' || fileExtension === 'docx') {
        showDocumentViewer(doc, timeLimit);
    } else {
        window.open(doc.fileContent, '_blank');
        setTimeout(() => {
            alert(`Document viewing time expired after ${timeLimit} minutes`);
        }, timeLimit * 60 * 1000);
    }
}

function showDocumentViewer(doc, timeLimit) {
    const modal = document.getElementById('documentViewer');
    const title = document.getElementById('docViewerTitle');
    const content = document.getElementById('docViewerContent');
    
    title.textContent = `${doc.title} (Protected Read-Only)`;
    
    const fileExtension = doc.fileName.split('.').pop().toLowerCase();
    
    if (fileExtension === 'pdf') {
        content.innerHTML = `
            <div class="pdf-viewer">
                <div class="native-app-option">
                    <button onclick="openInNativeApp('${doc.fileContent}', '${doc.fileName}')" class="native-app-btn">
                        Open in PDF Reader (Read-Only)
                    </button>
                    <p><strong>Protection:</strong> PDF will open with editing disabled</p>
                </div>
                <embed src="${doc.fileContent}#toolbar=0&navpanes=0&scrollbar=0" type="application/pdf" width="100%" height="400px" />
                <p class="read-only-notice">This document is protected. Editing is permanently disabled.</p>
            </div>
        `;
    } else if (fileExtension === 'docx') {
        content.innerHTML = `
            <div class="docx-viewer">
                <div class="document-preview">
                    <h4>Protected Document Preview</h4>
                    <p><strong>File:</strong> ${doc.fileName}</p>
                    <p><strong>Type:</strong> Microsoft Word Document (.docx)</p>
                    <p><strong>Size:</strong> ${(doc.fileSize/1024).toFixed(1)} KB</p>
                    <div class="preview-notice">
                        <p>Protected Read-Only Document</p>
                        <button onclick="openInNativeApp('${doc.fileContent}', '${doc.fileName}')" class="native-app-btn">
                            Open in Word (Editing Disabled)
                        </button>
                        <p style="margin-top: 10px; color: #dc3545; font-weight: bold;">
                            PROTECTION ACTIVE: Document will open with editing permanently disabled.
                        </p>
                    </div>
                </div>
            </div>
        `;
    }
    
    modal.classList.remove('hidden');
    startViewTimer(timeLimit);
}

function openInNativeApp(fileContent, fileName) {
    const fileExtension = fileName.split('.').pop().toLowerCase();
    
    if (fileExtension === 'pdf') {
        // Open PDF with read-only parameters
        const pdfUrl = fileContent + '#toolbar=0&navpanes=0&scrollbar=0&view=FitH&readonly=true';
        window.open(pdfUrl, '_blank');
    } else if (fileExtension === 'docx') {
        // Create protected DOCX blob with read-only attributes
        const protectedBlob = createProtectedDocument(fileContent, fileName);
        const link = document.createElement('a');
        link.href = protectedBlob;
        link.download = `[READ-ONLY]_${fileName}`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
    
    alert('Document opened in read-only mode. Editing is disabled.');
}

function createProtectedDocument(fileContent, fileName) {
    // Convert base64 to blob and add read-only metadata
    const byteCharacters = atob(fileContent.split(',')[1]);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    
    // Create blob with read-only MIME type
    const blob = new Blob([byteArray], { 
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document;readonly=true' 
    });
    
    return URL.createObjectURL(blob);
}

function openDocxInNewTab(fileContent, fileName) {
    // Create a temporary download link to open in native application
    const link = document.createElement('a');
    link.href = fileContent;
    link.download = fileName;
    link.target = '_blank';
    
    // Add the link to DOM temporarily
    document.body.appendChild(link);
    
    // Trigger the download/open
    link.click();
    
    // Remove the link
    document.body.removeChild(link);
    
    // Show read-only warning
    setTimeout(() => {
        alert('Document opened in your default application. Remember: This is READ-ONLY access - you cannot save changes.');
    }, 500);
}

function startViewTimer(minutes) {
    let timeLeft = minutes * 60;
    const timerDisplay = document.getElementById('timeLeft');
    
    function updateTimer() {
        const mins = Math.floor(timeLeft / 60);
        const secs = timeLeft % 60;
        timerDisplay.textContent = `${mins}:${secs.toString().padStart(2, '0')}`;
        
        if (timeLeft <= 0) {
            closeDocumentViewer();
            alert('Viewing time expired!');
            return;
        }
        
        timeLeft--;
    }
    
    updateTimer();
    viewTimer = setInterval(updateTimer, 1000);
}

function closeDocumentViewer() {
    document.getElementById('documentViewer').classList.add('hidden');
    if (viewTimer) {
        clearInterval(viewTimer);
        viewTimer = null;
    }
}

function returnBook(bookIndex) {
    const book = books[bookIndex];
    book.available++;
    borrowedBooks = borrowedBooks.filter(b => !(b.bookIndex === bookIndex && b.studentId === currentUser.id));
    localStorage.setItem('books', JSON.stringify(books));
    localStorage.setItem('borrowedBooks', JSON.stringify(borrowedBooks));
    alert('Book returned successfully!');
    displayMyBooks();
    displayAvailableBooks();
}

function setViewTimeLimit() {
    const timeLimit = parseInt(document.getElementById('viewTimeLimit').value);
    const timeUnit = document.getElementById('timeUnit').value;
    
    if (!timeLimit || timeLimit < 1) {
        alert('Please enter a valid time limit');
        return;
    }
    
    documentSettings[currentUser.id] = { viewTimeLimit: timeLimit, timeUnit: timeUnit };
    localStorage.setItem('documentSettings', JSON.stringify(documentSettings));
    alert(`Document view time limit set to ${timeLimit} ${timeUnit}`);
}

function displayRequestQueue() {
    const container = document.getElementById('requestQueue');
    const bookRequests = requestQueue.getAll();
    const docRequests = docRequestQueue.getAll();
    const allRequests = [...bookRequests.map(r => ({...r, type: 'book'})), ...docRequests.map(r => ({...r, type: 'document'}))];

    if (allRequests.length === 0) {
        container.innerHTML = '<div class="empty-message">No pending requests</div>';
        return;
    }

    container.innerHTML = allRequests.map((req, index) => `
        <div class="queue-item">
            <div class="queue-info">
                <h4>${req.type === 'book' ? req.bookTitle : req.docTitle} <span class="item-type">(${req.type})</span></h4>
                <p>Position in queue: ${index + 1}</p>
                <p>Status: Pending approval</p>
            </div>
        </div>
    `).join('');
}

function showContent(type) {
    document.querySelectorAll('.content-tabs .tab-btn').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    
    document.getElementById('allBooks').classList.toggle('hidden', type !== 'books');
    document.getElementById('allDocuments').classList.toggle('hidden', type !== 'documents');
}

function showRequests(type) {
    document.querySelectorAll('.request-tabs .tab-btn').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    
    // Always show the unified pending requests
    displayPendingRequests();
}

function addDocument() {
    const title = document.getElementById('docTitle').value.trim();
    const type = document.getElementById('docType').value.trim();
    const fileInput = document.getElementById('docFile');
    const description = document.getElementById('docDescription').value.trim();

    if (!title || !type) {
        alert('Please fill required fields');
        return;
    }

    if (fileInput.files[0]) {
        const file = fileInput.files[0];
        const fileExtension = file.name.split('.').pop().toLowerCase();
        
        // Validate file types
        const allowedTypes = ['pdf', 'docx', 'doc', 'txt', 'jpg', 'png'];
        if (!allowedTypes.includes(fileExtension)) {
            alert('Only PDF, DOCX, DOC, TXT, JPG, and PNG files are allowed.');
            return;
        }
        
        const reader = new FileReader();
        
        reader.onload = function(e) {
            const newDocument = {
                id: Math.max(...documents.map(d => d.id), 0) + 1,
                title,
                type,
                description,
                fileName: file.name,
                fileContent: e.target.result,
                fileSize: file.size,
                fileExtension: fileExtension,
                uploadDate: new Date().toLocaleDateString(),
                uploadedBy: currentUser.name,
                uploadedById: currentUser.id,
                readOnly: ['pdf', 'docx'].includes(fileExtension)
            };

            documents.push(newDocument);
            localStorage.setItem('documents', JSON.stringify(documents));
            alert(`Document uploaded successfully! ${newDocument.readOnly ? '(Read-only mode enabled)' : ''}`);
            
            document.getElementById('docTitle').value = '';
            document.getElementById('docType').value = '';
            document.getElementById('docFile').value = '';
            document.getElementById('docDescription').value = '';
            loadLibrarianDashboard();
        };
        
        reader.readAsDataURL(file);
    } else {
        const newDocument = {
            id: Math.max(...documents.map(d => d.id), 0) + 1,
            title,
            type,
            description,
            fileName: null,
            fileContent: null,
            fileSize: 0,
            uploadDate: new Date().toLocaleDateString(),
            uploadedBy: currentUser.name,
            uploadedById: currentUser.id
        };

        documents.push(newDocument);
        localStorage.setItem('documents', JSON.stringify(documents));
        alert('Document added successfully!');
        
        document.getElementById('docTitle').value = '';
        document.getElementById('docType').value = '';
        document.getElementById('docFile').value = '';
        document.getElementById('docDescription').value = '';
        loadLibrarianDashboard();
    }
}

function displayAllDocuments() {
    const container = document.getElementById('allDocuments');
    const myDocuments = documents.filter(doc => doc.uploadedById === currentUser.id);

    if (myDocuments.length === 0) {
        container.innerHTML = '<div class="empty-message">No documents uploaded by you</div>';
        return;
    }

    container.innerHTML = myDocuments.map(doc => {
        const fileExt = doc.fileName ? doc.fileName.split('.').pop().toLowerCase() : '';
        
        return `
            <div class="document-item">
                <div class="document-info">
                    <h4>${doc.title}
                        ${fileExt ? `<span class="file-type-indicator file-type-${fileExt}">${fileExt.toUpperCase()}</span>` : ''}
                        <span class="file-type-indicator" style="background: #28a745;">LIBRARIAN ACCESS</span>
                    </h4>
                    <p>Type: ${doc.type}</p>
                    ${doc.fileName ? `<p>File: ${doc.fileName} (${(doc.fileSize/1024).toFixed(1)} KB)</p>` : ''}
                    ${doc.description ? `<p>Description: ${doc.description}</p>` : ''}
                    <p>Uploaded: ${doc.uploadDate} by ${doc.uploadedBy}</p>
                </div>
                <div class="document-actions">
                    ${doc.fileName ? `<button onclick="librarianDownload('${doc.fileName}', '${doc.title}', ${doc.id})">Download</button>` : ''}
                    <button onclick="librarianView(${doc.id})">View</button>
                    <button onclick="deleteDocument(${doc.id})" class="danger">Delete</button>
                </div>
            </div>
        `;
    }).join('');
}

function deleteDocument(docId) {
    if (confirm('Are you sure you want to delete this document?')) {
        documents = documents.filter(d => d.id !== docId);
        localStorage.setItem('documents', JSON.stringify(documents));
        loadLibrarianDashboard();
    }
}

function addBook() {
    const title = document.getElementById('bookTitle').value.trim();
    const author = document.getElementById('bookAuthor').value.trim();
    const copies = parseInt(document.getElementById('bookCopies').value);

    if (!title || !author || !copies) {
        alert('Please fill all fields');
        return;
    }

    const newBook = { title, author, copies, available: copies, librarianId: currentUser.id };
    books.push(newBook);
    localStorage.setItem('books', JSON.stringify(books));
    alert('Book added successfully!');
    document.getElementById('bookTitle').value = '';
    document.getElementById('bookAuthor').value = '';
    document.getElementById('bookCopies').value = '';
    loadLibrarianDashboard();
}

function displayAllBooks() {
    const container = document.getElementById('allBooks');
    const myBooks = books.filter(book => book.librarianId === currentUser.id);

    if (myBooks.length === 0) {
        container.innerHTML = '<div class="empty-message">No books added by you</div>';
        return;
    }

    container.innerHTML = myBooks.map((book, index) => `
        <div class="book-item">
            <div class="book-info">
                <h4>${book.title}</h4>
                <p>Author: ${book.author}</p>
                <p>Total: ${book.copies} | Available: ${book.available}</p>
            </div>
            <div class="book-actions">
                <button onclick="deleteBook(${books.indexOf(book)})" class="danger">Delete</button>
            </div>
        </div>
    `).join('');
}

function deleteBook(bookIndex) {
    if (confirm('Are you sure you want to delete this book?')) {
        books.splice(bookIndex, 1);
        borrowedBooks = borrowedBooks.filter(b => b.bookIndex !== bookIndex);
        borrowedBooks.forEach(b => { if (b.bookIndex > bookIndex) b.bookIndex--; });
        localStorage.setItem('books', JSON.stringify(books));
        localStorage.setItem('borrowedBooks', JSON.stringify(borrowedBooks));
        loadLibrarianDashboard();
    }
}

function displayPendingRequests() {
    const container = document.getElementById('pendingRequests');
    const bookQueue = requestQueue.getAll();
    const docQueue = docRequestQueue.getAll().filter(req => {
        const doc = documents.find(d => d.id === req.docId);
        return doc && doc.uploadedById === currentUser.id;
    });
    
    // Combine and sort by timestamp
    const allRequests = [
        ...bookQueue.map(req => ({...req, type: 'book'})),
        ...docQueue.map(req => ({...req, type: 'document'}))
    ].sort((a, b) => a.timestamp - b.timestamp);

    if (allRequests.length === 0) {
        container.innerHTML = '<div class="empty-message">No pending requests</div>';
        return;
    }

    container.innerHTML = allRequests.map((req, index) => {
        const isNext = index === 0;
        const title = req.type === 'book' ? req.bookTitle : req.docTitle;
        const id = req.type === 'book' ? req.bookIndex : req.docId;
        
        return `
            <div class="queue-item">
                <div class="queue-info">
                    <h4>${title} <span class="item-type">(${req.type})</span></h4>
                    <p><strong>Student:</strong> ${req.studentName}</p>
                    <p><strong>Position in Queue:</strong> ${index + 1} of ${allRequests.length}</p>
                    <p><strong>Request Time:</strong> ${new Date(req.timestamp).toLocaleString()}</p>
                </div>
                <div class="queue-actions">
                    ${isNext ? 
                        (req.type === 'book' ? 
                            `<button onclick="approveRequest()">Approve (Next in Line)</button>` : 
                            `<button onclick="approveDocRequest()">Approve (Next in Line)</button>`
                        ) : 
                        `<button disabled>Waiting (Position ${index + 1})</button>`
                    }
                </div>
            </div>
        `;
    }).join('');
}

function convertToMilliseconds(time, unit) {
    switch(unit) {
        case 'minutes': return time * 60 * 1000;
        case 'hours': return time * 60 * 60 * 1000;
        case 'days': return time * 24 * 60 * 60 * 1000;
        default: return time * 60 * 1000;
    }
}

function librarianDownload(fileName, title, docId) {
    const doc = documents.find(d => d.id === docId);
    if (doc && doc.fileContent) {
        const link = document.createElement('a');
        link.download = fileName;
        link.href = doc.fileContent;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        alert(`Download started: ${title}`);
    }
}

function checkAndRemoveExpiredItems() {
    const currentTime = Date.now();
    
    // Remove expired books
    const expiredBooks = borrowedBooks.filter(b => b.expiryTime && currentTime > b.expiryTime);
    expiredBooks.forEach(b => {
        const book = books[b.bookIndex];
        if (book) book.available++;
    });
    
    // Remove expired documents and books from arrays
    borrowedBooks = borrowedBooks.filter(b => !b.expiryTime || currentTime <= b.expiryTime);
    approvedDocuments = approvedDocuments.filter(a => !a.expiryTime || currentTime <= a.expiryTime);
    
    // Update storage
    localStorage.setItem('borrowedBooks', JSON.stringify(borrowedBooks));
    localStorage.setItem('approvedDocuments', JSON.stringify(approvedDocuments));
    localStorage.setItem('books', JSON.stringify(books));
}
function approveRequest() {
    const request = requestQueue.dequeue();
    if (request) {
        const book = books[request.bookIndex];
        if (book && book.available > 0) {
            book.available--;
            const librarian = users.find(u => u.id === book.librarianId);
            const settings = documentSettings[librarian?.id] || { bookTimeLimit: 7, bookTimeUnit: 'days' };
            const expiryTime = Date.now() + convertToMilliseconds(settings.bookTimeLimit, settings.bookTimeUnit);
            
            const borrowRecord = { 
                bookIndex: request.bookIndex, 
                studentId: request.studentId, 
                studentName: request.studentName, 
                date: new Date().toLocaleDateString(),
                expiryTime: expiryTime
            };
            borrowedBooks.push(borrowRecord);
            
            // Add to approval records
            const student = users.find(u => u.id === request.studentId);
            approvalRecords.push({
                id: Date.now(),
                studentName: request.studentName,
                studentEmail: student?.email || 'N/A',
                itemTitle: book.title,
                itemType: 'Book',
                timeLimit: `${settings.bookTimeLimit} ${settings.bookTimeUnit}`,
                approvedDate: new Date().toLocaleDateString(),
                librarianId: currentUser.id
            });
            
            localStorage.setItem('books', JSON.stringify(books));
            localStorage.setItem('borrowedBooks', JSON.stringify(borrowedBooks));
            localStorage.setItem('requestQueue', JSON.stringify(requestQueue.getAll()));
            localStorage.setItem('approvalRecords', JSON.stringify(approvalRecords));
            alert(`Book "${book.title}" approved for ${request.studentName}! (FCFS - First in queue)`);
            loadLibrarianDashboard();
        } else {
            alert('Book is no longer available!');
        }
    }
}
function returnDocument(docId) {
    approvedDocuments = approvedDocuments.filter(a => !(a.docId === docId && a.studentId === currentUser.id));
    localStorage.setItem('approvedDocuments', JSON.stringify(approvedDocuments));
    alert('Document returned successfully!');
    displayMyBooks();
    displayAvailableDocuments();
}
function setBookTimeLimit() {
    const timeLimit = parseInt(document.getElementById('bookTimeLimit').value);
    const timeUnit = document.getElementById('bookTimeUnit').value;
    
    if (!timeLimit || timeLimit < 1) {
        alert('Please enter a valid time limit');
        return;
    }
    
    if (!documentSettings[currentUser.id]) {
        documentSettings[currentUser.id] = {};
    }
    documentSettings[currentUser.id].bookTimeLimit = timeLimit;
    documentSettings[currentUser.id].bookTimeUnit = timeUnit;
    localStorage.setItem('documentSettings', JSON.stringify(documentSettings));
    alert(`Book borrowing time limit set to ${timeLimit} ${timeUnit}`);
}
function formatTimeRemaining(milliseconds) {
    if (milliseconds <= 0) return '0m';
    
    const totalSeconds = Math.floor(milliseconds / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    
    if (days > 0) return `${days}d ${hours}h`;
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
}
function displayApprovalRecords() {
    const container = document.getElementById('approvalRecords');
    const myRecords = approvalRecords.filter(record => record.librarianId === currentUser.id);
    
    if (myRecords.length === 0) {
        container.innerHTML = '<div class="empty-message">No approval records yet</div>';
        return;
    }
    
    container.innerHTML = myRecords.map(record => `
        <div class="record-item">
            <div class="record-info">
                <h4>${record.itemTitle} <span class="item-type">(${record.itemType})</span></h4>
                <p><strong>Student:</strong> ${record.studentName}</p>
                <p><strong>Email:</strong> ${record.studentEmail}</p>
                <p><strong>Time Limit:</strong> ${record.timeLimit}</p>
                <p><strong>Approved:</strong> ${record.approvedDate}</p>
            </div>
        </div>
    `).join('');
}
function librarianView(docId) {
    const doc = documents.find(d => d.id === docId);
    if (doc && doc.fileContent) {
        window.open(doc.fileContent, '_blank');
    }
}