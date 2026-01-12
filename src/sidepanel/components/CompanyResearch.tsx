import type { CompanyData } from '../../types';

interface CompanyResearchProps {
  company: CompanyData | null;
  isLoading: boolean;
}

export default function CompanyResearch({ company, isLoading }: CompanyResearchProps) {
  if (isLoading) {
    return (
      <div className="p-4 bg-white rounded-lg border border-gray-200">
        <h3 className="font-semibold text-gray-900 mb-3">Company Research</h3>
        <div className="animate-pulse space-y-3">
          <div className="h-4 bg-gray-200 rounded w-3/4"></div>
          <div className="h-4 bg-gray-200 rounded w-1/2"></div>
          <div className="h-4 bg-gray-200 rounded w-2/3"></div>
        </div>
      </div>
    );
  }

  if (!company) {
    return (
      <div className="p-4 bg-white rounded-lg border border-gray-200">
        <h3 className="font-semibold text-gray-900 mb-3">Company Research</h3>
        <p className="text-sm text-gray-500">Company information not available.</p>
      </div>
    );
  }

  return (
    <div className="p-4 bg-white rounded-lg border border-gray-200">
      <h3 className="font-semibold text-gray-900 mb-3">Company Research</h3>

      <div className="space-y-3">
        {/* Company Name & Batch */}
        <div>
          <h4 className="text-lg font-semibold text-gray-900">{company.name}</h4>
          <div className="flex items-center gap-2 mt-1">
            {company.ycBatch && (
              <span className="px-2 py-0.5 bg-orange-100 text-orange-700 rounded text-xs font-medium">
                {company.ycBatch}
              </span>
            )}
            {company.stage && (
              <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded text-xs font-medium">
                {company.stage}
              </span>
            )}
          </div>
        </div>

        {/* Details */}
        <div className="grid grid-cols-2 gap-2 text-sm">
          {company.funding && (
            <div>
              <span className="text-gray-500">Funding:</span>
              <span className="ml-1 text-gray-900">{company.funding}</span>
            </div>
          )}
          {company.teamSize && (
            <div>
              <span className="text-gray-500">Team:</span>
              <span className="ml-1 text-gray-900">{company.teamSize}</span>
            </div>
          )}
          {company.location && (
            <div>
              <span className="text-gray-500">Location:</span>
              <span className="ml-1 text-gray-900">{company.location}</span>
            </div>
          )}
          {company.founded && (
            <div>
              <span className="text-gray-500">Founded:</span>
              <span className="ml-1 text-gray-900">{company.founded}</span>
            </div>
          )}
        </div>

        {/* Description */}
        {company.description && (
          <div>
            <h5 className="text-xs font-semibold text-gray-500 uppercase mb-1">About</h5>
            <p className="text-sm text-gray-700 line-clamp-4">{company.description}</p>
          </div>
        )}

        {/* Tags */}
        {company.tags && company.tags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {company.tags.slice(0, 5).map((tag, i) => (
              <span key={i} className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded text-xs">
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* Website Link */}
        {company.website && (
          <a
            href={company.website}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-orange-600 hover:text-orange-700 flex items-center gap-1"
          >
            Visit Website
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
          </a>
        )}
      </div>
    </div>
  );
}
