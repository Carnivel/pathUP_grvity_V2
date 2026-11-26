from rest_framework import serializers
from .models import (
    College, CollegeImage, CollegeVideo, Course, CollegeCourse, 
    University, Facility, Accreditation, EntranceExam, Stream, Specialization, Degree,
    Skill, Career, Job, Placement, StudentReview
)

class StreamSerializer(serializers.ModelSerializer):
    class Meta:
        model = Stream
        fields = '__all__'

class SpecializationSerializer(serializers.ModelSerializer):
    stream = StreamSerializer(read_only=True)
    class Meta:
        model = Specialization
        fields = '__all__'

class DegreeSerializer(serializers.ModelSerializer):
    class Meta:
        model = Degree
        fields = '__all__'

class CourseSerializer(serializers.ModelSerializer):
    degree = DegreeSerializer(read_only=True)
    specialization = SpecializationSerializer(read_only=True)
    class Meta:
        model = Course
        fields = '__all__'

class CollegeCourseSerializer(serializers.ModelSerializer):
    course = CourseSerializer(read_only=True)
    
    class Meta:
        model = CollegeCourse
        fields = '__all__'

class CollegeListSerializer(serializers.ModelSerializer):
    """Ultra-lightweight serializer for list pages — reads annotations, zero relation traversals."""
    university_name = serializers.CharField(source='university.name', read_only=True, default=None)
    course_count = serializers.IntegerField(read_only=True, default=0)
    min_fee = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True, default=None)
    logo_url = serializers.SerializerMethodField()
    
    class Meta:
        model = College
        fields = [
            'id', 'name', 'slug', 'city', 'state', 'district',
            'ownership_type', 'rating', 'established_year',
            'university_name', 'course_count', 'min_fee', 'website_url', 'logo_url'
        ]

    def get_logo_url(self, obj):
        request = self.context.get('request')
        if obj.logo and request:
            return request.build_absolute_uri(obj.logo.url)
        elif obj.logo:
            return obj.logo.url
        return None

class CollegeImageSerializer(serializers.ModelSerializer):
    image = serializers.SerializerMethodField()

    class Meta:
        model = CollegeImage
        fields = ['id', 'image', 'caption', 'is_primary']

    def get_image(self, obj):
        request = self.context.get('request')
        if obj.image and request:
            return request.build_absolute_uri(obj.image.url)
        elif obj.image:
            return obj.image.url
        return None


class CollegeVideoSerializer(serializers.ModelSerializer):
    class Meta:
        model = CollegeVideo
        fields = ['id', 'video_url', 'title']

class CollegeSerializer(serializers.ModelSerializer):
    """Full serializer for detail pages — includes nested course data and gallery images."""
    courses = CollegeCourseSerializer(source='offered_courses', many=True, read_only=True)
    images = CollegeImageSerializer(many=True, read_only=True)
    videos = CollegeVideoSerializer(many=True, read_only=True)
    logo_url = serializers.SerializerMethodField()

    class Meta:
        model = College
        fields = '__all__'

    def get_logo_url(self, obj):
        request = self.context.get('request')
        if obj.logo and request:
            return request.build_absolute_uri(obj.logo.url)
        elif obj.logo:
            return obj.logo.url
        return None

class SkillSerializer(serializers.ModelSerializer):
    class Meta:
        model = Skill
        fields = '__all__'

class CareerSerializer(serializers.ModelSerializer):
    skills = SkillSerializer(many=True, read_only=True)
    courses = CourseSerializer(many=True, read_only=True)
    
    class Meta:
        model = Career
        fields = '__all__'

class JobSerializer(serializers.ModelSerializer):
    associated_career = CareerSerializer(read_only=True)
    
    class Meta:
        model = Job
        fields = '__all__'

class PlacementSerializer(serializers.ModelSerializer):
    class Meta:
        model = Placement
        fields = '__all__'

class StudentReviewSerializer(serializers.ModelSerializer):
    class Meta:
        model = StudentReview
        fields = '__all__'


class CollegeComparisonSerializer(serializers.ModelSerializer):
    """
    Dedicated high-efficiency serializer for side-by-side college comparison.
    Extracts essential academic, financial, infrastructure, placement, and review metrics.
    """
    university_name = serializers.CharField(source='university.name', read_only=True, default=None)
    location = serializers.SerializerMethodField()
    logo_url = serializers.SerializerMethodField()
    accreditations = serializers.SerializerMethodField()
    facilities = serializers.SerializerMethodField()
    min_fee = serializers.SerializerMethodField()
    max_fee = serializers.SerializerMethodField()
    course_count = serializers.SerializerMethodField()
    degrees = serializers.SerializerMethodField()
    top_courses = serializers.SerializerMethodField()
    placements_summary = serializers.SerializerMethodField()
    reviews_summary = serializers.SerializerMethodField()

    class Meta:
        model = College
        fields = [
            'id', 'name', 'slug', 'city', 'state', 'district', 'location',
            'ownership_type', 'established_year', 'rating', 'university_name',
            'logo_url', 'website_url', 'email', 'phone_number',
            'accreditations', 'facilities', 'min_fee', 'max_fee',
            'course_count', 'degrees', 'top_courses',
            'placements_summary', 'reviews_summary'
        ]

    def get_location(self, obj):
        parts = [p for p in [obj.city, obj.state] if p]
        return ", ".join(parts) if parts else "Location Not Available"

    def get_logo_url(self, obj):
        request = self.context.get('request')
        if obj.logo and request:
            return request.build_absolute_uri(obj.logo.url)
        elif obj.logo:
            return obj.logo.url
        return None

    def get_accreditations(self, obj):
        return [
            {'body_name': acc.body_name, 'grade': acc.grade}
            for acc in obj.accreditations.all()
        ]

    def get_facilities(self, obj):
        return [fac.name for fac in obj.facilities.all()]

    def get_min_fee(self, obj):
        fees = [c.tuition_fee for c in obj.offered_courses.all() if c.tuition_fee and c.tuition_fee > 0]
        return float(min(fees)) if fees else None

    def get_max_fee(self, obj):
        fees = [c.tuition_fee for c in obj.offered_courses.all() if c.tuition_fee and c.tuition_fee > 0]
        return float(max(fees)) if fees else None

    def get_course_count(self, obj):
        return obj.offered_courses.count()

    def get_degrees(self, obj):
        degrees = set()
        for cc in obj.offered_courses.all():
            if cc.course and cc.course.degree:
                degrees.add(cc.course.degree.name)
        return sorted(list(degrees))

    def get_top_courses(self, obj):
        result = []
        for cc in list(obj.offered_courses.all())[:8]:
            degree_name = cc.course.degree.name if (cc.course and cc.course.degree) else ""
            spec_name = cc.course.specialization.name if (cc.course and cc.course.specialization) else ""
            result.append({
                'id': cc.id,
                'degree': degree_name,
                'specialization': spec_name,
                'full_name': f"{degree_name} in {spec_name}".strip(),
                'tuition_fee': float(cc.tuition_fee) if cc.tuition_fee is not None else None,
                'seat_intake': cc.seat_intake,
                'duration_years': float(cc.course_duration) if cc.course_duration is not None else (float(cc.course.duration_years) if cc.course and cc.course.duration_years else None),
                'cutoff_rank': cc.cutoff_rank or None,
            })
        return result

    def get_placements_summary(self, obj):
        rates = [float(cc.placement_rate) for cc in obj.offered_courses.all() if cc.placement_rate is not None]
        avg_salaries = [float(cc.average_salary) for cc in obj.offered_courses.all() if cc.average_salary is not None]
        high_salaries = [float(cc.highest_salary) for cc in obj.offered_courses.all() if cc.highest_salary is not None]
        return {
            'avg_placement_rate': round(sum(rates) / len(rates), 1) if rates else None,
            'avg_salary': round(sum(avg_salaries) / len(avg_salaries), 2) if avg_salaries else None,
            'highest_salary': max(high_salaries) if high_salaries else None,
        }

    def get_reviews_summary(self, obj):
        reviews = list(obj.reviews.all())
        count = len(reviews)
        if count == 0:
            return {
                'total_reviews': 0,
                'average_score': float(obj.rating) if obj.rating else None,
                'faculty': None,
                'placement': None,
                'infrastructure': None,
                'campus_life': None,
            }

        def safe_avg(attr):
            vals = [float(getattr(r, attr)) for r in reviews if getattr(r, attr) is not None]
            return round(sum(vals) / len(vals), 1) if vals else None

        return {
            'total_reviews': count,
            'average_score': float(obj.rating) if obj.rating else safe_avg('rating_score'),
            'faculty': safe_avg('rating_faculty'),
            'placement': safe_avg('rating_placement'),
            'infrastructure': safe_avg('rating_infrastructure'),
            'campus_life': safe_avg('rating_campus_life'),
        }
