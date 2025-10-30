// DOMAIN CLASSES
class Customer {
  constructor(customerID, customerName, customerPhoneNumber, customerEmail, customerPasswordHash) {
    this.customerID = customerID;
    this.customerName = customerName;
    this.customerPhoneNumber = customerPhoneNumber;
    this.customerEmail = customerEmail;
    this.customerPasswordHash = customerPasswordHash;
  }

  getCustomerID() {
    return this.customerID;
  }

  verifyPassword(password, encoder) {
    return encoder.matches(password, this.customerPasswordHash);
  }

  updateProfile(details) {
    if (!details) return false;
    this.customerName = details.name || this.customerName;
    this.customerPhoneNumber = details.phoneNumber || this.customerPhoneNumber;
    this.customerEmail = details.email || this.customerEmail;
    return true;
  }
}

class Slot {
  constructor(startTime, endTime) {
    this.startTime = new Date(startTime);
    this.endTime = new Date(endTime);
  }

  overlaps(other) {
    return this.startTime < other.endTime && this.endTime > other.startTime;
  }
}

class ReservationDetails {
  constructor(slot, numberOfGuests) {
    this.slot = slot;
    this.numberOfGuests = numberOfGuests;
  }
}

class Table {
  constructor(tableID, tableWaiter, tableCapacity, tableLocation) {
    this.tableID = tableID;
    this.tableWaiter = tableWaiter;
    this.tableCapacity = tableCapacity;
    this.tableLocation = tableLocation;
    this.availableSlots = [];
  }

  isAvailable(slot) {
    return this.availableSlots.some(s => !s.overlaps(slot));
  }

  markReserved(slot) {
    this.availableSlots = this.availableSlots.filter(s => !s.overlaps(slot));
    return true;
  }
}

class Restaurant {
  constructor(restaurantID, restaurantName, restaurantAddress, restaurantOpeningHours) {
    this.restaurantID = restaurantID;
    this.restaurantName = restaurantName;
    this.restaurantAddress = restaurantAddress;
    this.restaurantOpeningHours = restaurantOpeningHours;
    this.tables = [];
  }

  findAvailableTables(slot, guests) {
    return this.tables.filter(table => table.tableCapacity >= guests && table.isAvailable(slot));
  }

  addTable(table) {
    this.tables.push(table);
  }

  removeTable(tableId) {
    this.tables = this.tables.filter(t => t.tableID !== tableId);
  }
}

// PAYMENT CLASSES
class Payment {
  constructor(paymentID, paymentAmount, paymentMethod, paymentStatus, reservationID) {
    this.paymentID = paymentID;
    this.paymentAmount = paymentAmount;
    this.paymentMethod = paymentMethod;
    this.paymentStatus = paymentStatus;
    this.reservationID = reservationID;
  }

  processPayment() {
    this.paymentStatus = 'Processed';
    return true;
  }

  refundPayment() {
    this.paymentStatus = 'Refunded';
    return true;
  }
}

class PaymentMethod {
  processPayment() { return false; }
  refundPayment() { return false; }
}

class CreditCardPayment extends PaymentMethod {
  processPayment() { return true; }
  refundPayment() { return true; }
}

class CashPayment extends PaymentMethod {
  processPayment() { return true; }
  refundPayment() { return true; }
}

class PaymentProcessor {
  constructor(paymentRepository) {
    this.paymentMethods = [];
    this.paymentRepository = paymentRepository;
  }

  processPayment(payment) {
    const method = this.paymentMethods.find(m => m.constructor.name === payment.paymentMethod);
    return method ? method.processPayment() : false;
  }

  refundPayment(payment) {
    const method = this.paymentMethods.find(m => m.constructor.name === payment.paymentMethod);
    return method ? method.refundPayment() : false;
  }
}

// REPOSITORIES
class PaymentRepository {
  constructor() {
    this.payments = [];
  }

  save(payment) {
    this.payments.push(payment);
    return true;
  }

  findByID(paymentId) {
    return this.payments.find(p => p.paymentID === paymentId);
  }

  findByReservation(reservationId) {
    return this.payments.find(p => p.reservationID === reservationId);
  }
}

// RESERVATION CLASSES
class Reservation {
  constructor(reservationID, reservationDate, reservationTime, numberOfGuests, customer, table, details, payment) {
    this.reservationID = reservationID;
    this.reservationDate = reservationDate;
    this.reservationTime = reservationTime;
    this.numberOfGuests = numberOfGuests;
    this.reservationStatus = 'Pending';
    this.customer = customer;
    this.table = table;
    this.details = details;
    this.payment = payment;
  }

  confirm() {
    this.reservationStatus = 'Confirmed';
    return true;
  }

  cancel() {
    this.reservationStatus = 'Cancelled';
    return true;
  }

  updateDetails(details) {
    this.details = details;
    return true;
  }

  processPayment() {
    return this.payment ? this.payment.processPayment() : false;
  }
}

// SERVICE CLASSES
class AuthenticationService {
  constructor(userRepository, passwordEncoder) {
    this.userRepository = userRepository;
    this.passwordEncoder = passwordEncoder;
  }

  registerCustomer(details) {
    const encodedPassword = this.passwordEncoder.encode(details.password);
    const newCustomer = new Customer(Date.now(), details.name, details.phoneNumber, details.email, encodedPassword);
    this.userRepository.save(newCustomer);
    return new AuthResponse('token123', newCustomer);
  }

  login(email, password) {
    const user = this.userRepository.findByEmail(email);
    if (user && this.passwordEncoder.matches(password, user.customerPasswordHash)) {
      return new AuthResponse('token123', user);
    }
    return null;
  }

  getCurrentCustomer(token) {
    return this.userRepository.findByID(1); // Mock
  }
}

class ReservationManager {
  constructor(restaurant, notifier, authService, paymentProcessor) {
    this.restaurant = restaurant;
    this.notifier = notifier;
    this.authService = authService;
    this.paymentProcessor = paymentProcessor;
  }

  createReservation(token, details) {
    const customer = this.authService.getCurrentCustomer(token);
    const tables = this.restaurant.findAvailableTables(details.slot, details.numberOfGuests);
    if (tables.length === 0) return null;
    const table = tables[0];
    const reservation = new Reservation(Date.now(), new Date(), new Date(), details.numberOfGuests, customer, table, details, null);
    table.markReserved(details.slot);
    this.notifier.sendConfirmation();
    return reservation;
  }

  cancelReservation(token, reservationId) {
    this.notifier.sendCancellation();
    return true;
  }

  findReservation(token, reservationId) {
    return null; // Mock
  }

  getCustomerReservations(token) {
    return []; // Mock
  }

  processReservationPayment(token) {
    return false;
  }
}

// REPOSITORIES & INTERFACES
class UserRepository {
  constructor() {
    this.customers = [];
  }

  findByEmail(email) {
    return this.customers.find(c => c.customerEmail === email);
  }

  findByID(id) {
    return this.customers.find(c => c.customerID === id);
  }

  save(customer) {
    this.customers.push(customer);
    return true;
  }
}

class NotificationService {
  sendConfirmation() { return false; }
  sendCancellation() { return false; }
}

class EmailNotificationService extends NotificationService {
  sendConfirmation() { return true; }
  sendCancellation() { return true; }
}

// UI CLASS
class UI {
  constructor(authService, reservationManager, restaurant) {
    this.authService = authService;
    this.reservationManager = reservationManager;
    this.restaurant = restaurant;
    this.currentCustomer = null;
    this.isAuthenticated = false;
  }

  displayHomepage() {}
  displayLoginForm() {}
  displayRegistrationForm() {}
  displayReservationForm() {}
  displayDashboard(customer) {}
  displayReservationConfirmation(reservation) {}
  displayErrors(error) {}
  displayPaymentForm() {}
  handleLogin() {}
  handleLogout() {}
  handlePayment() {}
  handleRegistration() {}
  handleReservationRequest() {}
}

// SUPPORTING CLASSES
class PasswordEncoder {
  encode(rawPassword) {
    return btoa(rawPassword);
  }

  matches(rawPassword, encodedPassword) {
    return btoa(rawPassword) === encodedPassword;
  }
}

class AuthResponse {
  constructor(token, customer) {
    this.token = token;
    this.customer = customer;
  }
}

class CustomerDetails {
  constructor(name, email, password, phoneNumber) {
    this.name = name;
    this.email = email;
    this.password = password;
    this.phoneNumber = phoneNumber;
  }
}

class ProfileDetails {
  constructor(name, phoneNumber, email) {
    this.name = name;
    this.phoneNumber = phoneNumber;
    this.email = email;
  }
}
