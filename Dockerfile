FROM node:24-alpine AS frontend
WORKDIR /src
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY server/Deskline.Api.csproj server/
RUN dotnet restore server/Deskline.Api.csproj
COPY server/ server/
RUN dotnet publish server/Deskline.Api.csproj -c Release -o /app/publish --no-restore
COPY --from=frontend /src/dist /app/publish/wwwroot

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app
COPY --from=build /app/publish ./
EXPOSE 8080
USER app
ENTRYPOINT ["dotnet", "Deskline.Api.dll"]
