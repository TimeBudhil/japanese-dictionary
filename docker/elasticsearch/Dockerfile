# The one Elasticsearch image of the monorepo (D158): stock 9.4.8 plus the kuromoji and ICU
# analysis plugins (R14.2, R29.1). Both apps' compose stacks and integration tests build it from here.
FROM docker.elastic.co/elasticsearch/elasticsearch:9.4.8
RUN elasticsearch-plugin install --batch analysis-kuromoji analysis-icu
