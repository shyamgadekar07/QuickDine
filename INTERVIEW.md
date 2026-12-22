# QuickDine • Interview practice

## 45-second introduction

“My project is called QuickDine. It is a restaurant reservation application with three types of users. Diners can search for restaurants, check available seats and reserve a table. Restaurant owners manage their profiles and bookings. An administrator checks each listing before it becomes public. I used React and TypeScript for the interface and Node.js with Express for the API. The app supports MongoDB and includes a local demo mode. One problem I worked on was preventing two customers from booking the last available seats at the same time.”

Use this as a practice script. Describe only work you understand and can demonstrate. Explain the storage mode actually used in your demo.

## Flow samjho

1. Customer date aur guests choose karta hai. React slug aur date ke saath availability API call karta hai.
2. Server har slot ke liye confirmed bookings ke guests add karta hai. Agar 20 seats mein 6 booked hain, 14 seats baki hain.
3. Confirm karte waqt server dobara capacity check karta hai. Screen khulne ke baad doosra customer bhi booking kar sakta hai.
4. Booking save hone par unique reference milta hai. Cancel karne par record history mein rehta hai, par seats phir available hoti hain.

## Common questions and short English answers

**1. What problem does QuickDine solve?**  
Diners can see available time slots before making a reservation. Owners can track reservations in one place instead of maintaining a paper register.

**2. What is the architecture?**  
React sends HTTP requests to Express. Express checks the user and validates inputs. The storage layer uses Mongoose models with a local file for demonstrations or a MongoDB database when configured.

**3. Why are there three collections?**  
Users store account details, restaurants store venue settings and bookings connect a diner to a venue, date, time and guest count. References avoid duplicating full profiles.

**4. How does login work?**  
The server compares the password with a bcrypt hash. After a successful login it returns a signed token. Protected requests send the token in the Authorization header. The server checks it and loads the current user role.

**5. What is the difference between authentication and authorization?**  
Authentication identifies the user. Authorization checks what that user can do. A diner can cancel their own booking. An owner can manage bookings only for their own restaurant.

**6. How do you handle concurrent bookings?**  
A single server queues writes so the next request checks capacity after the previous save. I tested two simultaneous requests for the full capacity. Only one succeeded. Multiple server instances would need an atomic database operation or transaction.

**7. Why does an owner need approval again after editing?**  
A new profile or edit enters pending status. This lets an admin review changes before they become public. Current reservations remain accessible.

**8. What bug can you explain in detail?**  
The availability URL contained a restaurant slug while the controller expected an ID. I aligned the lookup with the slug and tested the seat count before and after cancellation.

**9. What happens when someone cancels?**  
The booking status changes to cancelled. Availability counts confirmed bookings only, so the seats become available again and the history is preserved.

**10. How did you test it?**  
I used HTTP integration tests for role permissions, invalid inputs, capacity, cancellations, approval and persistence. I also checked rendering with a simulated DOM. The Chromium test exercises all three roles at desktop and phone widths.

**11. Is it a MERN project?**  
With MongoDB enabled it uses MongoDB, Express, React and Node.js. The offline demonstration uses a JSON file with Mongoose validation. I state which mode is running.

**12. What would you improve next?**  
I would add per-venue time zones and database-level seat allocation, then support table duration and automatic booking reminders.

## Demo order

Start with the problem. Show a diner booking two seats. Point out the booking reference and reduced capacity. Show the same booking as owner. Finish with the admin approval screen and explain one limitation. Practise each answer aloud in two or three sentences.
