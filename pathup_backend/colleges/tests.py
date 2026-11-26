from django.test import TestCase, Client
from django.core.cache import cache
from unittest.mock import patch, MagicMock
from colleges.models import College, University, Course, Degree, Specialization, Stream, Facility, Accreditation, CollegeCourse, StudentReview
from colleges.tasks import calculate_trending_scores
import datetime

class SmartRankingLogicTests(TestCase):
    def setUp(self):
        cache.clear()
        # Create minimal DB setup
        self.stream = Stream.objects.create(name="Engineering")
        self.specialization = Specialization.objects.create(name="Computer Science", stream=self.stream)
        self.degree = Degree.objects.create(name="B.Tech")
        self.course = Course.objects.create(degree=self.degree, specialization=self.specialization)
        self.uni = University.objects.create(name="Test University")
        
        self.c1 = College.objects.create(name="College 1", city="Pune", state="Maharashtra", rating=4.5, university=self.uni, status='completed')
        self.c2 = College.objects.create(name="College 2", city="Mumbai", state="Maharashtra", rating=3.0, university=self.uni, status='completed')

    @patch('colleges.views.get_redis_connection')
    def test_api_view_increments_redis(self, mock_get_redis):
        client = Client()
        mock_redis = MagicMock()
        mock_get_redis.return_value = mock_redis
        
        # Test 1: Hit API, expect Redis HINCRBY
        res = client.get(f'/api/colleges/{self.c1.slug}/')
        self.assertEqual(res.status_code, 200)
        
        today = datetime.date.today().isoformat()
        expected_key = f"college:views:daily:{today}"
        
        # Confirm Redis logic was called
        mock_redis.hincrby.assert_called_once_with(expected_key, str(self.c1.id), 1)
        
        # Test 2: Hit API immediately again from same IP, expect Anti-Abuse guard to block it
        mock_redis.reset_mock()
        res = client.get(f'/api/colleges/{self.c1.slug}/')
        self.assertEqual(res.status_code, 200)
        mock_redis.hincrby.assert_not_called()

    @patch('colleges.tasks.get_redis_connection')
    def test_calculate_trending_scores(self, mock_get_redis):
        mock_redis = MagicMock()
        mock_get_redis.return_value = mock_redis
        
        # Mocking hgetall to return fake view counts for "today"
        # Since it loops over 8 days, we'll return {b'1': b'100'} for today, and {} for others
        def side_effect_hgetall(key):
            if datetime.date.today().isoformat() in key:
                return {str(self.c1.id).encode(): b'100', str(self.c2.id).encode(): b'20'}
            return {}
            
        mock_redis.hgetall.side_effect = side_effect_hgetall
        
        calculate_trending_scores()
        
        # Verify the pipeline was constructed
        self.assertTrue(mock_redis.pipeline.called)
        pipeline = mock_redis.pipeline.return_value
        
        # The key assertion: Did it call ZADD for the global and city pipelines?
        pipeline.zadd.assert_any_call('rankings:trending:global', {str(self.c1.id): (4.5 * 50) + (100 * 30), str(self.c2.id): (3.0 * 50) + (20 * 30)})
        pipeline.zadd.assert_any_call('rankings:trending:city:pune', {str(self.c1.id): (4.5 * 50) + (100 * 30)})
        self.assertTrue(pipeline.execute.called)

    @patch('colleges.views.get_redis_connection')
    def test_trending_api_endpoint(self, mock_get_redis):
        client = Client()
        mock_redis = MagicMock()
        mock_get_redis.return_value = mock_redis
        
        # Mock ZREVRANGE to return our college IDs
        mock_redis.zrevrange.return_value = [str(self.c2.id).encode('utf-8'), str(self.c1.id).encode('utf-8')]
        
        res = client.get('/api/colleges/trending/')
        self.assertEqual(res.status_code, 200)
        
        data = res.json()
        self.assertEqual(data['count'], 2)
        # Verify hydration maintained the mocked exact sorted order (c2 then c1)
        self.assertEqual(data['results'][0]['id'], self.c2.id)
        self.assertEqual(data['results'][1]['id'], self.c1.id)
        
        # Test City filter parameter
        mock_redis.reset_mock()
        mock_redis.zrevrange.return_value = [str(self.c1.id).encode('utf-8')]
        res = client.get('/api/colleges/trending/?city=pune')
        self.assertEqual(res.status_code, 200)
        mock_redis.zrevrange.assert_called_with('rankings:trending:city:pune', 0, 9)


class CollegeComparisonAPITests(TestCase):
    def setUp(self):
        self.client = Client()
        self.uni = University.objects.create(name="Autonomous University", location="Bangalore")
        self.stream = Stream.objects.create(name="Computer Technology")
        self.spec_cs = Specialization.objects.create(name="AI & Data Science", stream=self.stream)
        self.spec_cyber = Specialization.objects.create(name="Cybersecurity", stream=self.stream)
        self.degree = Degree.objects.create(name="B.Tech")
        self.course_cs = Course.objects.create(degree=self.degree, specialization=self.spec_cs)
        self.course_cyber = Course.objects.create(degree=self.degree, specialization=self.spec_cyber)

        # Facilities
        self.f_library = Facility.objects.create(name="Digital Library")
        self.f_sports = Facility.objects.create(name="Sports Complex")
        self.f_wifi = Facility.objects.create(name="High-speed Wi-Fi")
        self.f_hostel = Facility.objects.create(name="AC Hostels")

        # Accreditations
        self.acc_naac = Accreditation.objects.create(body_name="NAAC", grade="A++")
        self.acc_nba = Accreditation.objects.create(body_name="NBA", grade="Tier 1")

        # Colleges (completed)
        self.college_a = College.objects.create(
            name="Institute of Technology Alpha",
            city="Bengaluru",
            state="Karnataka",
            rating=4.7,
            ownership_type="Private",
            established_year=1995,
            university=self.uni,
            status='completed'
        )
        self.college_a.facilities.add(self.f_library, self.f_sports, self.f_wifi)
        self.college_a.accreditations.add(self.acc_naac, self.acc_nba)

        self.college_b = College.objects.create(
            name="National Engineering College Beta",
            city="Mysuru",
            state="Karnataka",
            rating=4.2,
            ownership_type="Government",
            established_year=1980,
            university=self.uni,
            status='completed'
        )
        self.college_b.facilities.add(self.f_library, self.f_hostel, self.f_wifi)
        self.college_b.accreditations.add(self.acc_naac)

        self.college_c = College.objects.create(
            name="Gamma Institute of Science",
            city="Hubballi",
            state="Karnataka",
            rating=3.9,
            ownership_type="Aided",
            established_year=2005,
            university=self.uni,
            status='completed'
        )

        # Draft college (should be ignored by published manager)
        self.college_draft = College.objects.create(
            name="Unpublished Draft Institute",
            city="Bengaluru",
            state="Karnataka",
            rating=2.5,
            status='draft'
        )

        # Offered courses
        CollegeCourse.objects.create(
            college=self.college_a,
            course=self.course_cs,
            tuition_fee=125000.00,
            seat_intake=120,
            placement_rate=92.5,
            average_salary=750000.00,
            highest_salary=2800000.00,
        )
        CollegeCourse.objects.create(
            college=self.college_a,
            course=self.course_cyber,
            tuition_fee=135000.00,
            seat_intake=60,
            placement_rate=88.0,
            average_salary=650000.00,
            highest_salary=1800000.00,
        )
        CollegeCourse.objects.create(
            college=self.college_b,
            course=self.course_cs,
            tuition_fee=45000.00,
            seat_intake=90,
            placement_rate=85.0,
            average_salary=550000.00,
            highest_salary=1500000.00,
        )

        # Reviews
        StudentReview.objects.create(
            college_reference=self.college_a,
            rating_score=4.8,
            rating_faculty=4.9,
            rating_placement=4.7,
            rating_infrastructure=4.6,
            rating_campus_life=4.5,
            review_text="World class faculty and cutting-edge labs."
        )

    def test_compare_by_ids_success(self):
        url = f"/api/colleges/compare/?ids={self.college_a.id},{self.college_b.id}"
        res = self.client.get(url)
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data['count'], 2)
        self.assertEqual(len(data['colleges']), 2)

        # Verify colleges in requested order
        col_a_data = data['colleges'][0]
        col_b_data = data['colleges'][1]
        self.assertEqual(col_a_data['id'], self.college_a.id)
        self.assertEqual(col_b_data['id'], self.college_b.id)

        # Verify comparative attributes
        self.assertEqual(col_a_data['min_fee'], 125000.0)
        self.assertEqual(col_a_data['max_fee'], 135000.0)
        self.assertEqual(col_a_data['course_count'], 2)
        self.assertIn("B.Tech", col_a_data['degrees'])
        self.assertEqual(col_b_data['min_fee'], 45000.0)

        # Verify placement summary
        self.assertIsNotNone(col_a_data['placements_summary']['avg_placement_rate'])
        self.assertEqual(col_a_data['placements_summary']['highest_salary'], 2800000.0)

        # Verify facilities matrix (union and intersection)
        facilities_matrix = data['facilities_matrix']
        self.assertIn("Digital Library", facilities_matrix['common_facilities'])
        self.assertIn("High-speed Wi-Fi", facilities_matrix['common_facilities'])
        self.assertNotIn("Sports Complex", facilities_matrix['common_facilities'])
        self.assertIn("Sports Complex", facilities_matrix['all_facilities'])
        self.assertIn("AC Hostels", facilities_matrix['all_facilities'])

    def test_compare_by_slugs_success(self):
        url = f"/api/colleges/compare/?slugs={self.college_a.slug},{self.college_b.slug}"
        res = self.client.get(url)
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data['count'], 2)
        self.assertEqual(data['colleges'][0]['slug'], self.college_a.slug)

    def test_compare_missing_params(self):
        res = self.client.get("/api/colleges/compare/")
        self.assertEqual(res.status_code, 400)
        self.assertIn("error", res.json())

    def test_compare_single_college_fails(self):
        res = self.client.get(f"/api/colleges/compare/?ids={self.college_a.id}")
        self.assertEqual(res.status_code, 400)
        self.assertIn("At least 2 colleges", res.json()['error'])

    def test_compare_more_than_four_fails(self):
        url = f"/api/colleges/compare/?ids=1,2,3,4,5"
        res = self.client.get(url)
        self.assertEqual(res.status_code, 400)
        self.assertIn("maximum of 4", res.json()['error'])

    def test_compare_invalid_id_format(self):
        res = self.client.get("/api/colleges/compare/?ids=abc,def")
        self.assertEqual(res.status_code, 400)
        self.assertIn("Must be an integer", res.json()['error'])

    def test_compare_draft_college_not_included(self):
        # Request college_a and draft college. Since draft is not published, only 1 valid college is found -> 404
        res = self.client.get(f"/api/colleges/compare/?ids={self.college_a.id},{self.college_draft.id}")
        self.assertEqual(res.status_code, 404)
        self.assertIn("valid published", res.json()['error'])
