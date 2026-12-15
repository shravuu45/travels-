-- Travel and Tourism Management System: 16 tables. Run ONCE in MySQL Workbench.

CREATE TABLE Customers (customer_id INT PRIMARY KEY AUTO_INCREMENT, first_name VARCHAR(50) NOT NULL, last_name VARCHAR(50) NOT NULL, email VARCHAR(100) NOT NULL UNIQUE, phone VARCHAR(15), date_of_birth DATE, gender VARCHAR(20), address VARCHAR(255), city VARCHAR(50), registration_date DATE);
CREATE TABLE Agents (agent_id INT PRIMARY KEY AUTO_INCREMENT, first_name VARCHAR(50) NOT NULL, last_name VARCHAR(50) NOT NULL, email VARCHAR(100) NOT NULL UNIQUE, phone VARCHAR(15), agency_name VARCHAR(100), license_number VARCHAR(50) UNIQUE, joining_date DATE, agent_status VARCHAR(20) DEFAULT 'Active');
CREATE TABLE Countries (country_id INT PRIMARY KEY AUTO_INCREMENT, country_name VARCHAR(100) NOT NULL UNIQUE, country_code VARCHAR(5) UNIQUE, capital VARCHAR(100), currency VARCHAR(50), language VARCHAR(100), continent VARCHAR(50), population BIGINT, country_description TEXT);
CREATE TABLE Destinations (destination_id INT PRIMARY KEY AUTO_INCREMENT, country_id INT NOT NULL, destination_name VARCHAR(100) NOT NULL, destination_type VARCHAR(50), city VARCHAR(100), best_visit_month VARCHAR(50), average_cost DECIMAL(10,2), popularity_rating DECIMAL(3,1), description TEXT, FOREIGN KEY (country_id) REFERENCES Countries(country_id));
CREATE TABLE Packages (package_id INT PRIMARY KEY AUTO_INCREMENT, package_name VARCHAR(100) NOT NULL, package_type VARCHAR(50), duration_days INT, price DECIMAL(10,2) NOT NULL, max_travelers INT, start_date DATE, end_date DATE, package_status VARCHAR(30) DEFAULT 'Available', package_description TEXT);
CREATE TABLE Hotels (hotel_id INT PRIMARY KEY AUTO_INCREMENT, destination_id INT NOT NULL, hotel_name VARCHAR(100) NOT NULL, hotel_type VARCHAR(50), address VARCHAR(255), phone VARCHAR(15), email VARCHAR(100), star_rating INT, room_count INT, hotel_status VARCHAR(30) DEFAULT 'Active', FOREIGN KEY (destination_id) REFERENCES Destinations(destination_id));
CREATE TABLE Transport (transport_id INT PRIMARY KEY AUTO_INCREMENT, transport_name VARCHAR(100) NOT NULL, transport_type VARCHAR(50), vehicle_number VARCHAR(30) UNIQUE, operator_name VARCHAR(100), source_location VARCHAR(100), destination_location VARCHAR(100), departure_time DATETIME, arrival_time DATETIME, seat_capacity INT, ticket_price DECIMAL(10,2), transport_status VARCHAR(30) DEFAULT 'Available');
CREATE TABLE Bookings (booking_id INT PRIMARY KEY AUTO_INCREMENT, customer_id INT NOT NULL, agent_id INT NOT NULL, package_id INT NOT NULL, booking_date DATE NOT NULL, travel_date DATE NOT NULL, number_of_travelers INT, total_amount DECIMAL(10,2), booking_status VARCHAR(30) DEFAULT 'Pending', payment_status VARCHAR(30) DEFAULT 'Pending', special_request TEXT, FOREIGN KEY (customer_id) REFERENCES Customers(customer_id), FOREIGN KEY (agent_id) REFERENCES Agents(agent_id), FOREIGN KEY (package_id) REFERENCES Packages(package_id));
CREATE TABLE Travelers (traveler_id INT PRIMARY KEY AUTO_INCREMENT, booking_id INT NOT NULL, first_name VARCHAR(50) NOT NULL, last_name VARCHAR(50) NOT NULL, date_of_birth DATE, gender VARCHAR(20), passport_number VARCHAR(30) UNIQUE, nationality VARCHAR(50), contact_number VARCHAR(15), traveler_type VARCHAR(30), FOREIGN KEY (booking_id) REFERENCES Bookings(booking_id));
CREATE TABLE Payments (payment_id INT PRIMARY KEY AUTO_INCREMENT, booking_id INT NOT NULL, payment_amount DECIMAL(10,2) NOT NULL, payment_date DATETIME, payment_method VARCHAR(30), transaction_id VARCHAR(100) UNIQUE, payment_status VARCHAR(30), currency VARCHAR(10), refund_amount DECIMAL(10,2) DEFAULT 0, payment_remarks TEXT, FOREIGN KEY (booking_id) REFERENCES Bookings(booking_id));
CREATE TABLE Reviews (review_id INT PRIMARY KEY AUTO_INCREMENT, customer_id INT NOT NULL, package_id INT NOT NULL, booking_id INT NOT NULL, rating INT, review_title VARCHAR(150), review_description TEXT, review_date DATE, review_status VARCHAR(30) DEFAULT 'Published', helpful_count INT DEFAULT 0, FOREIGN KEY (customer_id) REFERENCES Customers(customer_id), FOREIGN KEY (package_id) REFERENCES Packages(package_id), FOREIGN KEY (booking_id) REFERENCES Bookings(booking_id));
CREATE TABLE Itineraries (itinerary_id INT PRIMARY KEY AUTO_INCREMENT, booking_id INT NOT NULL, destination_id INT NOT NULL, day_number INT, activity_name VARCHAR(100), activity_date DATE, start_time TIME, end_time TIME, activity_description TEXT, estimated_cost DECIMAL(10,2), FOREIGN KEY (booking_id) REFERENCES Bookings(booking_id), FOREIGN KEY (destination_id) REFERENCES Destinations(destination_id));
CREATE TABLE Package_Destinations (package_destination_id INT PRIMARY KEY AUTO_INCREMENT, package_id INT NOT NULL, destination_id INT NOT NULL, visit_order INT, stay_days INT, arrival_date DATE, departure_date DATE, local_guide_included BOOLEAN DEFAULT FALSE, destination_notes TEXT, FOREIGN KEY (package_id) REFERENCES Packages(package_id), FOREIGN KEY (destination_id) REFERENCES Destinations(destination_id));
CREATE TABLE Hotel_Rooms (room_id INT PRIMARY KEY AUTO_INCREMENT, hotel_id INT NOT NULL, room_number VARCHAR(20) NOT NULL, room_type VARCHAR(50), bed_type VARCHAR(50), capacity INT, price_per_night DECIMAL(10,2), availability_status VARCHAR(30) DEFAULT 'Available', floor_number INT, room_description TEXT, FOREIGN KEY (hotel_id) REFERENCES Hotels(hotel_id), UNIQUE (hotel_id, room_number));
CREATE TABLE Enquiries (enquiry_id INT PRIMARY KEY AUTO_INCREMENT, customer_id INT NOT NULL, agent_id INT NOT NULL, destination_id INT NOT NULL, enquiry_date DATE, enquiry_type VARCHAR(50), message TEXT, preferred_travel_date DATE, enquiry_status VARCHAR(30) DEFAULT 'Open', response_notes TEXT, FOREIGN KEY (customer_id) REFERENCES Customers(customer_id), FOREIGN KEY (agent_id) REFERENCES Agents(agent_id), FOREIGN KEY (destination_id) REFERENCES Destinations(destination_id));
CREATE TABLE Booking_Transport (booking_transport_id INT PRIMARY KEY AUTO_INCREMENT, booking_id INT NOT NULL, transport_id INT NOT NULL, travel_date DATE, seat_number VARCHAR(20), passenger_count INT, transport_amount DECIMAL(10,2), pickup_location VARCHAR(100), drop_location VARCHAR(100), FOREIGN KEY (booking_id) REFERENCES Bookings(booking_id), FOREIGN KEY (transport_id) REFERENCES Transport(transport_id));

INSERT INTO Customers VALUES
(1,'Aarav','Shah','aarav.shah@example.com','9876500001','2001-04-12','Male','Andheri East','Mumbai','2026-01-10'),
(2,'Priya','Patil','priya.patil@example.com','9876500002','2002-08-21','Female','Kothrud','Pune','2026-01-12'),
(3,'Rahul','Verma','rahul.verma@example.com','9876500003','1999-02-15','Male','Dwarka','Delhi','2026-02-01'),
(4,'Sneha','Joshi','sneha.joshi@example.com','9876500004','2000-11-05','Female','Navrangpura','Ahmedabad','2026-02-15'),
(5,'Kabir','Khan','kabir.khan@example.com','9876500005','2001-06-18','Male','Panaji','Goa','2026-03-01');
INSERT INTO Agents VALUES
(1,'Amit','Desai','amit.desai@travel.example','9811100001','Sky Travel','LIC1001','2023-01-10','Active'),
(2,'Neha','Kulkarni','neha.k@travel.example','9811100002','Holiday Makers','LIC1002','2022-06-15','Active'),
(3,'Rohan','Mehta','rohan.m@travel.example','9811100003','World Tours','LIC1003','2024-03-20','Active'),
(4,'Pooja','Nair','pooja.n@travel.example','9811100004','Happy Journey','LIC1004','2021-09-01','Active'),
(5,'Vikas','Rao','vikas.rao@travel.example','9811100005','Trip Planner','LIC1005','2025-02-01','Active');
INSERT INTO Countries VALUES
(1,'India','IN','New Delhi','Indian Rupee','Hindi','Asia',1420000000,'South Asian country'),
(2,'France','FR','Paris','Euro','French','Europe',68000000,'European country'),
(3,'Japan','JP','Tokyo','Yen','Japanese','Asia',124000000,'East Asian country'),
(4,'Italy','IT','Rome','Euro','Italian','Europe',59000000,'Country known for historic cities'),
(5,'Thailand','TH','Bangkok','Baht','Thai','Asia',71000000,'Southeast Asian country');
INSERT INTO Destinations VALUES
(1,1,'Goa Beaches','Beach','Goa','November-February',15000.00,4.8,'Beaches and coastal attractions'),
(2,2,'Eiffel Tower','Landmark','Paris','April-June',50000.00,4.9,'Famous Paris landmark'),
(3,3,'Mount Fuji','Mountain','Shizuoka','March-May',65000.00,4.7,'Iconic Japanese mountain'),
(4,4,'Colosseum','Historical','Rome','April-May',55000.00,4.8,'Ancient Roman amphitheatre'),
(5,5,'Phuket Island','Island','Phuket','November-March',35000.00,4.6,'Island destination in Thailand');
INSERT INTO Packages VALUES
(1,'Goa Beach Holiday','Family',4,15000.00,10,'2026-12-10','2026-12-14','Available','Four-day Goa holiday'),
(2,'Paris Explorer','International',6,50000.00,8,'2026-12-12','2026-12-18','Available','Paris sightseeing package'),
(3,'Japan Adventure','Adventure',7,65000.00,6,'2026-12-15','2026-12-22','Available','Japan and Mount Fuji tour'),
(4,'Italy Heritage Tour','Cultural',5,55000.00,10,'2026-12-18','2026-12-23','Available','Historic Italy tour'),
(5,'Thailand Escape','International',5,35000.00,12,'2026-12-20','2026-12-25','Available','Phuket island holiday');
INSERT INTO Hotels VALUES
(1,1,'Goa Sea View Hotel','Resort','Calangute, Goa','8322000001','goa@hotel.example',4,80,'Active'),
(2,2,'Paris Central Stay','Luxury','Central Paris','3312000002','paris@hotel.example',5,100,'Active'),
(3,3,'Fuji Mountain Inn','Lodge','Near Mount Fuji','8132000003','fuji@hotel.example',3,40,'Active'),
(4,4,'Roma Heritage Hotel','Boutique','Central Rome','3906000004','rome@hotel.example',4,60,'Active'),
(5,5,'Phuket Palm Resort','Resort','Patong, Phuket','6676000005','phuket@hotel.example',5,90,'Active');
INSERT INTO Transport VALUES
(1,'Indigo Express','Flight','FL101','Indigo Airlines','Mumbai','Goa','2026-12-10 08:00:00','2026-12-10 09:15:00',180,3500.00,'Available'),
(2,'Rajdhani Express','Train','TR202','Indian Railways','Mumbai','Delhi','2026-12-11 16:00:00','2026-12-12 08:00:00',500,2200.00,'Available'),
(3,'Neeta Travels','Bus','MH03AB1234','Neeta Travels','Mumbai','Pune','2026-12-12 07:00:00','2026-12-12 10:30:00',45,600.00,'Available'),
(4,'Air India Flight','Flight','FL404','Air India','Delhi','Paris','2026-12-13 09:00:00','2026-12-13 15:00:00',160,25000.00,'Available'),
(5,'Phuket Ferry','Ferry','FY505','Island Ferries','Phuket','Phi Phi Island','2026-12-14 10:00:00','2026-12-14 11:30:00',100,900.00,'Available');
INSERT INTO Bookings VALUES
(1,1,1,1,'2026-11-20','2026-12-10',2,30000.00,'Confirmed','Paid','Window seats requested'),
(2,2,2,2,'2026-11-21','2026-12-12',2,100000.00,'Confirmed','Paid','Vegetarian meals'),
(3,3,3,3,'2026-11-22','2026-12-15',1,65000.00,'Pending','Pending','Airport pickup required'),
(4,4,4,4,'2026-11-23','2026-12-18',2,110000.00,'Confirmed','Paid','Guided city tour'),
(5,5,5,5,'2026-11-24','2026-12-20',3,105000.00,'Confirmed','Paid','Family rooms requested');
INSERT INTO Travelers VALUES
(1,1,'Aarav','Shah','2001-04-12','Male','P1000001','Indian','9876500001','Adult'),
(2,1,'Mira','Shah','2003-05-14','Female','P1000002','Indian','9876500006','Adult'),
(3,2,'Priya','Patil','2002-08-21','Female','P1000003','Indian','9876500002','Adult'),
(4,3,'Rahul','Verma','1999-02-15','Male','P1000004','Indian','9876500003','Adult'),
(5,4,'Sneha','Joshi','2000-11-05','Female','P1000005','Indian','9876500004','Adult');
INSERT INTO Payments VALUES
(1,1,30000.00,'2026-11-20 12:00:00','UPI','TXN10001','Success','INR',0.00,'Full payment received'),
(2,2,100000.00,'2026-11-21 13:00:00','Card','TXN10002','Success','INR',0.00,'Full payment received'),
(3,3,20000.00,'2026-11-22 14:00:00','Net Banking','TXN10003','Pending','INR',0.00,'Advance payment pending'),
(4,4,110000.00,'2026-11-23 15:00:00','UPI','TXN10004','Success','INR',0.00,'Full payment received'),
(5,5,105000.00,'2026-11-24 16:00:00','Card','TXN10005','Success','INR',0.00,'Full payment received');
INSERT INTO Reviews VALUES
(1,1,1,1,5,'Excellent trip','Enjoyed the Goa beaches','2026-12-15','Published',4),
(2,2,2,2,4,'Beautiful city','Paris tour was wonderful','2026-12-20','Published',3),
(3,3,3,3,5,'Amazing adventure','Mount Fuji was memorable','2026-12-25','Published',5),
(4,4,4,4,4,'Great heritage tour','Loved the historic places','2026-12-26','Published',2),
(5,5,5,5,5,'Lovely holiday','Phuket was beautiful','2026-12-27','Published',6);
INSERT INTO Itineraries VALUES
(1,1,1,1,'Beach visit','2026-12-10','10:00:00','13:00:00','Visit Goa beach',1000.00),
(2,2,2,1,'Eiffel Tower visit','2026-12-12','09:00:00','12:00:00','Visit Eiffel Tower',3000.00),
(3,3,3,1,'Mount Fuji tour','2026-12-15','08:00:00','15:00:00','Guided mountain sightseeing',5000.00),
(4,4,4,1,'Colosseum visit','2026-12-18','10:00:00','13:00:00','Explore Roman history',2500.00),
(5,5,5,1,'Island sightseeing','2026-12-20','09:00:00','14:00:00','Explore Phuket island',2000.00);
INSERT INTO Package_Destinations VALUES
(1,1,1,1,4,'2026-12-10','2026-12-14',TRUE,'Explore Goa beaches'),
(2,2,2,1,6,'2026-12-12','2026-12-18',TRUE,'Explore Paris landmarks'),
(3,3,3,1,7,'2026-12-15','2026-12-22',TRUE,'Visit Mount Fuji'),
(4,4,4,1,5,'2026-12-18','2026-12-23',TRUE,'Explore historic Rome'),
(5,5,5,1,5,'2026-12-20','2026-12-25',FALSE,'Enjoy Phuket island');
INSERT INTO Hotel_Rooms VALUES
(1,1,'G101','Deluxe','Double',2,3500.00,'Available',1,'Sea-facing deluxe room'),
(2,2,'P201','Suite','King',2,12000.00,'Available',2,'Central Paris suite'),
(3,3,'F301','Standard','Twin',2,5000.00,'Available',3,'Mountain-view room'),
(4,4,'R401','Premium','Queen',2,8000.00,'Available',4,'Historic city-view room'),
(5,5,'PH501','Family','King',4,9000.00,'Available',5,'Family resort room');
INSERT INTO Enquiries VALUES
(1,1,1,1,'2026-11-01','Package','Need Goa package details','2026-12-10','Resolved','Package details shared'),
(2,2,2,2,'2026-11-02','Hotel','Need Paris hotel options','2026-12-12','Resolved','Hotel options shared'),
(3,3,3,3,'2026-11-03','Transport','Need Japan travel details','2026-12-15','Open','Follow-up required'),
(4,4,4,4,'2026-11-04','Package','Need Italy tour information','2026-12-18','Resolved','Itinerary shared'),
(5,5,5,5,'2026-11-05','General','Need Phuket holiday details','2026-12-20','Open','Awaiting customer response');
INSERT INTO Booking_Transport VALUES
(1,1,1,'2026-12-10','A1-A2',2,7000.00,'Mumbai Airport','Goa Airport'),
(2,2,2,'2026-12-12','B10-B11',2,4400.00,'Mumbai Central','Delhi Station'),
(3,3,3,'2026-12-15','C05',1,600.00,'Mumbai','Pune'),
(4,4,4,'2026-12-18','D20-D21',2,50000.00,'Delhi Airport','Paris Airport'),
(5,5,5,'2026-12-20','F10-F12',3,2700.00,'Phuket Pier','Phi Phi Island');


CREATE TABLE IF NOT EXISTS User_Logins (customer_id INT PRIMARY KEY, salt CHAR(32) NOT NULL, password_hash CHAR(64) NOT NULL, FOREIGN KEY (customer_id) REFERENCES Customers(customer_id));
