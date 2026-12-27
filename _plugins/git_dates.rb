# frozen_string_literal: true

require "open3"
require "time"

# Gives every page its real dates, read from Git, instead of the build time:
#   published_at      first commit of the file (the post date for posts)
#   last_modified_at  last commit of the file (also used by jekyll-sitemap)
# Without the full Git history the dates are left out rather than guessed.
module GitDates
  module_function

  def git(dir, *args)
    out, status = Open3.capture2("git", "-C", dir, "-c", "core.quotepath=off", *args, :err => File::NULL)
    status.success? ? out : nil
  end

  def load(dir)
    return {} unless git(dir, "rev-parse", "--is-shallow-repository")&.strip == "false"

    dates = {}
    time = nil
    git(dir, "log", "--format=@%cI", "--name-only").to_s.force_encoding("UTF-8").each_line(:chomp => true) do |line|
      if line.start_with?("@")
        time = Time.iso8601(line[1..])
      elsif !line.empty?
        # Newest commit comes first: keep it as modified, keep overwriting created
        (dates[line] ||= { :modified => time })[:created] = time
      end
    end
    dates
  end
end

Jekyll::Hooks.register :site, :post_read do |site|
  dates = GitDates.load(site.source)
  Jekyll.logger.warn "Git dates:", "full Git history not found, page dates left out" if dates.empty?

  (site.pages + site.documents).each do |doc|
    found = dates[doc.relative_path.delete_prefix("/")]
    next unless found

    is_post = doc.respond_to?(:collection) && doc.collection.label == "posts"
    published = is_post ? doc.date : found[:created]
    doc.data["published_at"] = published
    doc.data["last_modified_at"] ||= [found[:modified], published].max
  end
end
