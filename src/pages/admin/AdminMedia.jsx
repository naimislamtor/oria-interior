import MediaLibrary from '../../components/admin/MediaLibrary'

function AdminMedia() {
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">মিডিয়া লাইব্রেরি</h1>
        <p className="text-sm text-gray-500 mt-1">
          প্রতিটা প্রজেক্টের জন্য একটা ফোল্ডার বানিয়ে ছবি/ভিডিও আপলোড করুন। ছবিতে ক্লিক করলে সরাসরি লিংক পাবেন। এখান থেকে মুছলে Cloudinary থেকেও মুছে যায়।
        </p>
      </div>
      <MediaLibrary mode="page" />
    </div>
  )
}

export default AdminMedia
