create table books(
	id serial primary key,
	title varchar(255) not null,
	author varchar(255) not null,
	isbn varchar(20),
	rating integer check(rating>=1 and rating <=10),
	notes text,
	date_read date not null default current_date
);

INSERT INTO books (title, author, isbn, rating, notes, date_read)
VALUES 
(
    'Atomic Habits', 
    'James Clear', 
    '9780735211292', 
    9, 
    'Small habits compound over time. Focus on systems instead of goals.', 
    '2025-11-15'
),
(
    'Deep Work', 
    'Cal Newport', 
    '9781455586691', 
    8, 
    'The ability to focus without distraction is becoming increasingly rare and valuable.', 
    '2026-01-20'
);