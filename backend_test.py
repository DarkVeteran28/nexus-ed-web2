#!/usr/bin/env python3
import requests
import sys
import json
import time
from datetime import datetime, timedelta

class SchoolManagementAPITester:
    def __init__(self, base_url="https://scholar-hub-168.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tokens = {}  # Store tokens for different roles
        self.users = {}   # Store user data for different roles
        self.classes = []  # Store created classes
        self.students = []  # Store student data
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []

    def log(self, message):
        """Log test messages"""
        print(f"[{datetime.now().strftime('%H:%M:%S')}] {message}")

    def run_test(self, name, method, endpoint, expected_status, data=None, role=None, description=""):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        
        if role and role in self.tokens:
            headers['Authorization'] = f'Bearer {self.tokens[role]}'

        self.tests_run += 1
        self.log(f"Testing {name} - {description}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=30)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=30)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                self.log(f"✅ PASSED - {name} (Status: {response.status_code})")
                try:
                    return True, response.json() if response.text else {}
                except:
                    return True, {}
            else:
                self.failed_tests.append({
                    "test": name,
                    "expected": expected_status,
                    "actual": response.status_code,
                    "response": response.text[:200] if response.text else "No response"
                })
                self.log(f"❌ FAILED - {name} (Expected: {expected_status}, Got: {response.status_code})")
                self.log(f"   Response: {response.text[:200]}")
                return False, {}

        except requests.exceptions.RequestException as e:
            self.failed_tests.append({
                "test": name,
                "error": str(e),
                "expected": expected_status
            })
            self.log(f"❌ FAILED - {name} (Network Error: {str(e)})")
            return False, {}

    def test_authentication(self):
        """Test authentication for all three roles"""
        self.log("\n=== Testing Authentication ===")
        
        # Test users provided in the testing requirements
        test_users = {
            "admin": {"email": "admin@school.edu", "mobile": "+1234567890", "password": "admin123", "role": "admin"},
            "teacher": {"email": "teacher@school.edu", "mobile": "+1234567891", "password": "teacher123", "role": "teacher"},
            "student": {"email": "student@school.edu", "mobile": "+1234567892", "password": "student123", "role": "student"}
        }

        # First, try to register users (might fail if already exist)
        for role, user_data in test_users.items():
            success, response = self.run_test(
                f"Register {role}",
                "POST",
                "auth/register",
                200,
                user_data,
                description=f"Register {role} user"
            )
            if success:
                self.tokens[role] = response.get('token')
                self.users[role] = response.get('user')
                self.log(f"✅ {role.title()} registered and token stored")

        # Now try to login all users
        for role, user_data in test_users.items():
            success, response = self.run_test(
                f"Login {role}",
                "POST",
                "auth/login",
                200,
                {"email": user_data["email"], "password": user_data["password"]},
                description=f"Login {role} user"
            )
            if success:
                self.tokens[role] = response.get('token')
                self.users[role] = response.get('user')
                self.log(f"✅ {role.title()} logged in and token stored")

        # Test token validation with /users/me
        for role in ["admin", "teacher", "student"]:
            if role in self.tokens:
                success, response = self.run_test(
                    f"Validate {role} token",
                    "GET",
                    "users/me",
                    200,
                    role=role,
                    description=f"Validate {role} authentication"
                )

    def test_admin_functionality(self):
        """Test admin-specific features"""
        if "admin" not in self.tokens:
            self.log("❌ Skipping admin tests - no admin token available")
            return

        self.log("\n=== Testing Admin Functionality ===")
        
        # Test class creation
        class_data = {
            "name": f"Test Class {datetime.now().strftime('%H%M%S')}",
            "grade": "Grade 10"
        }
        success, response = self.run_test(
            "Create Class",
            "POST",
            "classes",
            200,
            class_data,
            role="admin",
            description="Admin creates new class"
        )
        if success:
            self.classes.append(response)
            self.log(f"✅ Class created with ID: {response.get('id')}")

        # Test get all classes
        success, response = self.run_test(
            "Get All Classes",
            "GET", 
            "classes",
            200,
            role="admin",
            description="Admin retrieves all classes"
        )
        if success:
            self.log(f"✅ Retrieved {len(response)} classes")

        # Test calendar event creation
        if self.classes:
            event_data = {
                "title": "Test Event",
                "description": "Test event description",
                "date": (datetime.now() + timedelta(days=7)).isoformat(),
                "event_type": "exam"
            }
            success, response = self.run_test(
                "Create Calendar Event",
                "POST",
                "calendar/events",
                200,
                event_data,
                role="admin",
                description="Admin creates calendar event"
            )

    def test_teacher_functionality(self):
        """Test teacher-specific features"""
        if "teacher" not in self.tokens:
            self.log("❌ Skipping teacher tests - no teacher token available")
            return

        self.log("\n=== Testing Teacher Functionality ===")

        # Get classes for teacher
        success, classes_response = self.run_test(
            "Teacher Get Classes",
            "GET",
            "classes",
            200,
            role="teacher",
            description="Teacher retrieves classes"
        )

        # Test AI lesson plan generation
        lesson_data = {
            "subject": "Mathematics",
            "topic": "Quadratic Equations",
            "grade": "Grade 10",
            "additional_context": "Focus on real-world applications"
        }
        success, response = self.run_test(
            "Generate AI Lesson Plan",
            "POST",
            "ai/lesson-plan",
            200,
            lesson_data,
            role="teacher",
            description="Teacher generates AI lesson plan"
        )
        if success:
            self.log(f"✅ AI lesson plan generated (Length: {len(response.get('lesson_plan', ''))} chars)")
        
        # Test adding marks (if students exist)
        if self.classes and "student" in self.users:
            mark_data = {
                "student_id": self.users["student"]["id"],
                "subject": "Mathematics", 
                "marks": 85.0,
                "max_marks": 100.0,
                "exam_type": "Quiz",
                "date": datetime.now().isoformat()
            }
            success, response = self.run_test(
                "Add Student Marks",
                "POST",
                "marks",
                200,
                mark_data,
                role="teacher",
                description="Teacher adds marks for student"
            )

    def test_student_functionality(self):
        """Test student-specific features"""
        if "student" not in self.tokens:
            self.log("❌ Skipping student tests - no student token available")
            return

        self.log("\n=== Testing Student Functionality ===")

        student_id = self.users["student"]["id"]

        # Test getting student marks
        success, response = self.run_test(
            "Get Student Marks",
            "GET",
            f"marks/student/{student_id}",
            200,
            role="student",
            description="Student retrieves their marks"
        )
        if success:
            self.log(f"✅ Retrieved {len(response)} marks for student")

        # Test AI performance analysis
        analysis_data = {"student_id": student_id}
        success, response = self.run_test(
            "Generate AI Performance Analysis",
            "POST",
            "ai/analyze-performance",
            200,
            analysis_data,
            role="student", 
            description="Student generates AI performance analysis"
        )
        if success:
            analysis = response.get('analysis', '')
            self.log(f"✅ AI analysis generated (Length: {len(analysis)} chars)")

    def test_chat_functionality(self):
        """Test chat/messaging functionality"""
        self.log("\n=== Testing Chat Functionality ===")

        if not self.classes or "student" not in self.tokens:
            self.log("❌ Skipping chat tests - no class or student token available")
            return

        class_id = self.classes[0]["id"]

        # Test sending a message
        message_data = {
            "class_id": class_id,
            "text": f"Test message from student at {datetime.now().strftime('%H:%M:%S')}"
        }
        success, response = self.run_test(
            "Send Chat Message",
            "POST",
            "messages",
            200,
            message_data,
            role="student",
            description="Student sends chat message"
        )

        # Test retrieving messages
        success, response = self.run_test(
            "Get Chat Messages",
            "GET",
            f"messages/{class_id}",
            200,
            role="student",
            description="Retrieve chat messages for class"
        )
        if success:
            self.log(f"✅ Retrieved {len(response)} messages for class")

    def test_calendar_and_homework(self):
        """Test calendar and homework functionality"""
        self.log("\n=== Testing Calendar and Homework ===")

        # Test getting calendar events
        success, response = self.run_test(
            "Get Calendar Events",
            "GET",
            "calendar/events",
            200,
            role="student",
            description="Get calendar events"
        )
        if success:
            self.log(f"✅ Retrieved {len(response)} calendar events")

        # Test homework functionality (teacher creates, student views)
        if self.classes and "teacher" in self.tokens:
            class_id = self.classes[0]["id"]
            hw_data = {
                "class_id": class_id,
                "title": "Test Homework",
                "description": "Complete exercises 1-10",
                "due_date": (datetime.now() + timedelta(days=3)).isoformat()
            }
            success, response = self.run_test(
                "Create Homework",
                "POST",
                "homework",
                200,
                hw_data,
                role="teacher",
                description="Teacher creates homework"
            )

            # Student views homework
            success, response = self.run_test(
                "Get Homework",
                "GET",
                f"homework/{class_id}",
                200,
                role="student",
                description="Student views homework for class"
            )
            if success:
                self.log(f"✅ Retrieved {len(response)} homework items")

    def test_analytics_endpoints(self):
        """Test analytics functionality"""
        self.log("\n=== Testing Analytics Endpoints ===")

        if self.classes and "admin" in self.tokens:
            class_id = self.classes[0]["id"]
            success, response = self.run_test(
                "Get Class Analytics",
                "GET",
                f"marks/class/{class_id}",
                200,
                role="admin",
                description="Admin gets class analytics"
            )
            if success:
                self.log(f"✅ Retrieved analytics for {len(response)} students")

    def run_all_tests(self):
        """Run all test suites"""
        start_time = time.time()
        self.log("🚀 Starting School Management API Tests...")
        self.log(f"Base URL: {self.base_url}")

        try:
            # Run test suites in order
            self.test_authentication()
            self.test_admin_functionality()
            self.test_teacher_functionality() 
            self.test_student_functionality()
            self.test_chat_functionality()
            self.test_calendar_and_homework()
            self.test_analytics_endpoints()

        except Exception as e:
            self.log(f"❌ Test execution failed: {str(e)}")

        # Print final results
        duration = time.time() - start_time
        self.log(f"\n=== TEST RESULTS ===")
        self.log(f"Tests Run: {self.tests_run}")
        self.log(f"Tests Passed: {self.tests_passed}")
        self.log(f"Tests Failed: {len(self.failed_tests)}")
        self.log(f"Success Rate: {(self.tests_passed/self.tests_run*100):.1f}%" if self.tests_run > 0 else "0%")
        self.log(f"Duration: {duration:.2f}s")

        if self.failed_tests:
            self.log(f"\n=== FAILED TESTS ===")
            for i, test in enumerate(self.failed_tests, 1):
                self.log(f"{i}. {test.get('test', 'Unknown')}")
                if 'error' in test:
                    self.log(f"   Error: {test['error']}")
                else:
                    self.log(f"   Expected: {test.get('expected')}, Got: {test.get('actual')}")
                    self.log(f"   Response: {test.get('response', 'No response')}")

        return self.tests_passed == self.tests_run

if __name__ == "__main__":
    tester = SchoolManagementAPITester()
    success = tester.run_all_tests()
    sys.exit(0 if success else 1)