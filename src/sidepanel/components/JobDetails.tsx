import type { JobData } from '../../types';

interface JobDetailsProps {
  job: JobData | null;
}

export default function JobDetails({ job }: JobDetailsProps) {
  if (!job) {
    return (
      <div className="p-4 bg-white rounded-lg border border-gray-200">
        <h3 className="font-semibold text-gray-900 mb-3">Job Details</h3>
        <p className="text-sm text-gray-500">No job data available. Navigate to a job listing on workatastartup.com.</p>
      </div>
    );
  }

  return (
    <div className="p-4 bg-white rounded-lg border border-gray-200">
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="font-semibold text-gray-900">{job.title}</h3>
          <p className="text-sm text-gray-600">{job.company}</p>
        </div>
        {job.location && (
          <span className="px-2 py-1 bg-gray-100 text-gray-600 rounded text-xs">
            {job.location}
          </span>
        )}
      </div>

      {job.salary && (
        <p className="text-sm text-green-600 font-medium mb-3">{job.salary}</p>
      )}

      {/* Requirements */}
      {job.requirements.length > 0 && job.requirements[0] !== 'Requirements not found on page' && (
        <div className="mb-3">
          <h4 className="text-xs font-semibold text-gray-500 uppercase mb-2">Requirements</h4>
          <ul className="text-sm text-gray-700 space-y-1">
            {job.requirements.slice(0, 5).map((req, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="text-orange-500 mt-1">*</span>
                <span className="line-clamp-2">{req}</span>
              </li>
            ))}
            {job.requirements.length > 5 && (
              <li className="text-gray-500 text-xs">+{job.requirements.length - 5} more</li>
            )}
          </ul>
        </div>
      )}

      {/* Responsibilities */}
      {job.responsibilities.length > 0 && job.responsibilities[0] !== 'Responsibilities not found on page' && (
        <div>
          <h4 className="text-xs font-semibold text-gray-500 uppercase mb-2">Responsibilities</h4>
          <ul className="text-sm text-gray-700 space-y-1">
            {job.responsibilities.slice(0, 4).map((resp, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="text-blue-500 mt-1">*</span>
                <span className="line-clamp-2">{resp}</span>
              </li>
            ))}
            {job.responsibilities.length > 4 && (
              <li className="text-gray-500 text-xs">+{job.responsibilities.length - 4} more</li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
